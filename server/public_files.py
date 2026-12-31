"""Static file access policy for the optional local admin host."""
from pathlib import Path

PUBLIC_ROOT_FILES = {
    "index.html", "404.html", "about.html", "camp.html", "competition.html",
    "contact.html", "hotel.html", "judges.html", "partner-search.html",
    "prizes.html", "registration.html", "rules-regulations.html",
    "schedule.html", "vendors.html", "favicon.ico",
}
PUBLIC_EXTENSIONS = {
    "assets": {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".avif", ".ico", ".pdf", ".woff", ".woff2"},
    "css": {".css"},
    "js": {".js"},
}


def public_file(root, filename):
    """True only for an expected public regular file, never a symlink or dotfile."""
    parts = filename.split("/")
    if any(not part or part.startswith(".") or "\\" in part for part in parts):
        return False
    if len(parts) == 1:
        if filename not in PUBLIC_ROOT_FILES:
            return False
    elif parts[0] not in PUBLIC_EXTENSIONS or Path(parts[-1]).suffix.lower() not in PUBLIC_EXTENSIONS[parts[0]]:
        return False

    target = Path(root)
    for part in parts:
        target /= part
        if target.is_symlink():
            return False
    return target.is_file()
