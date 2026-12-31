"""Offline security regression tests; uses only built-in dependencies + Node."""
import importlib.util
import json
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import unittest
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("public_files", ROOT / "server/public_files.py")
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)

class FormParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside = False
        self.fields = []
        self.submit = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'form' and attrs.get('id') == 'contact-form':
            self.inside = True
        if self.inside and tag in {'input', 'textarea'}:
            self.fields.append(attrs)
        if self.inside and tag == 'button' and attrs.get('type') == 'submit':
            self.submit = attrs

    def handle_endtag(self, tag):
        if tag == 'form':
            self.inside = False

class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ('href', 'src'):
            if attrs.get(key):
                self.refs.append(attrs[key])
        self.refs.extend(item.strip().split()[0] for item in attrs.get('srcset', '').split(',') if item.strip())

class SecurityRegression(unittest.TestCase):
    def test_optional_flask_file_policy(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in ('index.html','assets/forms/blank.pdf','css/style.css','js/main.js',
                         'server/.secret_key','server/admin_auth.json','server/app.py',
                         'data/backups/old.json','data/content.json','.git/config',
                         'admin/admin.js','assets/.private.png','assets/raw.json'):
                f = root / name
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_text('SYNTHETIC TEST DATA')
            (root/'assets/link.png').symlink_to(root/'server/.secret_key')
            for path in ('index.html','assets/forms/blank.pdf','css/style.css','js/main.js'):
                self.assertTrue(policy.public_file(root, path), path)
            for path in ('server/.secret_key','server/admin_auth.json','server/app.py',
                         'data/backups/old.json','data/content.json','.git/config',
                         'admin/admin.js','assets/.private.png','assets/raw.json',
                         'assets/link.png','assets/../server/admin_auth.json','/index.html',
                         'assets\\..\\server\\.secret_key','missing.html'):
                self.assertFalse(policy.public_file(root,path), path)

    def test_static_allowlist(self):
        # No changes to production or real credentials: copy only this checkout and insert dummy files.
        with tempfile.TemporaryDirectory() as tmp:
            fixture = Path(tmp)/'fixture'
            shutil.copytree(ROOT, fixture, ignore=shutil.ignore_patterns('.git','dist','__pycache__'))
            for name in ('server/.secret_key','server/admin_auth.json','data/backups/test.json','assets/.private.png','assets/raw.json','dist/stale.txt'):
                f = fixture / name
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_text('SYNTHETIC PRIVATE FIXTURE')
            subprocess.run(['node','scripts/prepare-public.mjs'],cwd=fixture,check=True)
            out = fixture / 'dist'
            for name in ('server','scripts','admin','data','README.md','vercel.json','assets/.private.png','assets/raw.json','stale.txt'):
                self.assertFalse((out/name).exists(), name)
            # All known public pages/registration PDFs and styles remain byte-identical.
            for name in policy.PUBLIC_ROOT_FILES:
                expected=(fixture/name).read_bytes()
                if name.endswith('.html'):
                    expected=expected.replace(b' &middot; <a href="/admin">Admin</a>', b'')
                self.assertEqual((out/name).read_bytes(), expected, name)
            for folder in policy.PUBLIC_EXTENSIONS:
                for path in (fixture/folder).rglob('*'):
                    rel = str(path.relative_to(fixture))
                    if path.is_file() and policy.public_file(fixture, rel):
                        self.assertEqual((out/rel).read_bytes(), path.read_bytes(), rel)
            for page in out.glob('*.html'):
                parser=LinkParser(); parser.feed(page.read_text())
                for ref in parser.refs:
                    u=urlparse(ref)
                    if u.scheme or u.netloc or not u.path or u.path.startswith('#'):
                        continue
                    local=out/u.path.lstrip('/')
                    self.assertTrue(local.exists(), f'{page.name}: {ref}')
            (fixture/'assets/link.png').symlink_to(fixture/'server/.secret_key')
            result=subprocess.run(['node','scripts/prepare-public.mjs'],cwd=fixture,capture_output=True)
            self.assertNotEqual(result.returncode,0)
            self.assertFalse((fixture/'dist/assets/link.png').exists())

    def test_contact_form_never_serializes_personal_fields(self):
        parser = FormParser(); parser.feed((ROOT/'contact.html').read_text())
        self.assertEqual(len(parser.fields), 5)
        self.assertTrue(all('name' not in a for a in parser.fields))
        self.assertIn('disabled', parser.submit)
        handler = (ROOT/'js/main.js').read_text()
        self.assertLess(handler.index("form.addEventListener('submit'"), handler.index("submit.disabled = false"))
        self.assertIn("e.preventDefault()",handler)
        self.assertIn("encodeURIComponent(subject)",handler)
        self.assertIn("encodeURIComponent(body)",handler)

    def test_generated_pages_match_source(self):
        self.assertIn('id="contact-form"', (ROOT/'scripts/build.py').read_text())
        config=json.loads((ROOT/'vercel.json').read_text())
        self.assertEqual(config['outputDirectory'],'dist')
        self.assertTrue(config['cleanUrls'])
        self.assertFalse(config['trailingSlash'])
        self.assertEqual(config['buildCommand'],'node scripts/prepare-public.mjs')
        headers={x['key']:x['value'] for x in config['headers'][0]['headers']}
        self.assertEqual(headers['X-Content-Type-Options'],'nosniff')
        self.assertEqual(headers['X-Frame-Options'],'DENY')
        self.assertIn("frame-ancestors 'none'",headers['Content-Security-Policy'])

if __name__ == '__main__':
    unittest.main(verbosity=2)
