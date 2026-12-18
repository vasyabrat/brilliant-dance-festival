"""Rebuild the standalone design preview; never used on the live branch."""
from pathlib import Path
import json, re, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(ROOT/'scripts/build.py')],cwd=ROOT,check=True)
pages=sorted(ROOT.glob('*.html'))
ARROW='<span aria-hidden="true">↗</span>'
hero='''<section class="preview-hero" aria-labelledby="preview-title">
 <div class="preview-hero-grid container">
  <div class="preview-hero-copy">
   <div class="preview-kicker"><i></i> BERKELEY HEIGHTS, NJ <b> / </b> 2027 EDITION</div>
   <h1 id="preview-title"><span>Brilliant</span><small>Dance Festival</small></h1>
   <p class="preview-intro">Two days to train. One day to take the floor.</p>
   <div class="preview-dates"><div><b>JAN 08–09</b><span>Training camp</span></div><div><b>JAN 10</b><span>Competition</span></div></div>
   <div class="actions"><a class="btn btn-light" href="registration.html">Competition registration <span aria-hidden="true">↗</span></a><a class="btn btn-ghost" href="camp.html">Explore camp <span aria-hidden="true">↗</span></a></div>
  </div>
  <div class="preview-stage" data-tilt aria-hidden="true">
   <div class="stage-grid"></div><div class="stage-glow"></div>
   <div class="stage-frame"><span>01 / THE FLOOR</span><span>BRILLIANT ’27</span></div>
   <div class="stage-rings"><i></i><i></i><i></i></div>
   <span class="stage-year">27</span>
   <picture><source srcset="assets/images/camp-couple.webp" type="image/webp"><img src="assets/images/camp-couple.png" alt="" width="765" height="1000" fetchpriority="high" decoding="async"></picture>
   <div class="stage-caption"><b>01—03</b><span>BALLROOM / LATIN</span></div>
  </div>
 </div>
 <div class="hero-foot container"><a href="#weekend"><span aria-hidden="true">↓</span> Explore the weekend</a><span>Embassy Suites by Hilton · Berkeley Heights</span></div>
</section>'''
weekend='''<section id="weekend" class="preview-weekend section" aria-labelledby="weekend-title">
 <div class="container"><div class="editorial-head"><div><p class="eyebrow">01 / The Weekend</p><h2 id="weekend-title">Find your place<br>on the floor.</h2></div><p>Train Friday and Saturday, compete Sunday, or make it a full weekend. You can register for either event separately.</p></div>
 <div class="weekend-grid">
  <a class="weekend-card wc-camp" href="camp.html"><i aria-hidden="true">08</i><p>FRI–SAT / JAN 8–9</p><h3>Training Camp</h3><span>Private lessons, lectures and practice rounds</span><em aria-hidden="true">↗</em></a>
  <a class="weekend-card wc-comp" href="competition.html"><i aria-hidden="true">10</i><p>SUN / JAN 10</p><h3>Competition</h3><span>Ballroom, Latin, Smooth and Rhythm</span><em aria-hidden="true">↗</em></a>
 </div></div></section>
 <section class="preview-experience" aria-labelledby="experience-title">
  <div class="experience-sticky container"><div class="scene-art" aria-hidden="true"><div class="scene-grid"></div><div class="scene-fallback"></div><canvas id="sculpture"></canvas><div class="scene-legend">BRILLIANT / MOTION STUDY <span>01 — 03</span></div></div>
   <div class="experience-copy"><p class="eyebrow">02 / In Motion</p><h2 id="experience-title">Three days.<br>One floor.</h2><p>Follow the weekend from private lessons to the final rounds.</p>
    <div class="scene-dates" aria-label="Weekend details">
     <article class="scene-card active" data-scene="0"><span class="scene-index">01</span><div><p>Friday, January 8</p><a href="camp.html">Camp · Day One <span aria-hidden="true">↗</span></a></div></article>
     <article class="scene-card" data-scene="1"><span class="scene-index">02</span><div><p>Saturday, January 9</p><a href="camp.html">Camp · Day Two <span aria-hidden="true">↗</span></a></div></article>
     <article class="scene-card" data-scene="2"><span class="scene-index">03</span><div><p>Sunday, January 10</p><a href="schedule.html">Competition Schedule <span aria-hidden="true">↗</span></a></div></article>
    </div><a class="experience-skip" href="#event-info">Skip to event information <span aria-hidden="true">↓</span></a>
   </div>
  </div>
 </section>'''
media='''<section class="section media-preview" aria-labelledby="partner-title"><div class="container">
 <div class="editorial-head"><div><p class="eyebrow">03 / Official Media</p><h2 id="partner-title">Take the weekend home.</h2></div><p>DS.Sight films camp and competition. NZM Dance Photo covers January 10 photos.</p></div>
 <div class="media-grid">
  <article><p class="eyebrow">JAN 8–9 · OPTIONAL MEDIA ADD-ON</p><h3>Two-day camp coverage <b>$300</b></h3><p>Private-lesson video clips, photos with your coaches and videos of every practice round you dance. Individual practice-round videos can be booked separately for $20 each.</p><a class="btn btn-secondary" href="https://www.dssight.com/brilliant-camp?package=coverage#bc-book-wrap" target="_blank" rel="noopener">Explore camp media <span aria-hidden="true">↗</span></a></article>
  <article><p class="eyebrow">JAN 10 · COMPETITION</p><h3>Competition video + photos</h3><p>Book video with DS.Sight and submit a separate photo request to NZM. Use the same dancer or couple name and email on both forms. Video and photos are paid for separately.</p><a class="btn btn-secondary" href="https://www.dssight.com/preorder#bundles" target="_blank" rel="noopener">See how to book both <span aria-hidden="true">↗</span></a></article>
 </div></div></section>'''
for page in pages:
 s=page.read_text()
 s=s.replace('<meta name="viewport"', '<meta name="robots" content="noindex,nofollow"><meta name="viewport"',1)
 s=s.replace('<link rel="stylesheet" href="css/style.css">','<link rel="stylesheet" href="css/style.css">\n<link rel="stylesheet" href="css/preview.css">')
 s=re.sub(r'<script type="application/ld\+json">.*?</script>\s*','',s,flags=re.S)
 s=s.replace('<body>', '<body'+(' class="preview-home"' if page.name=='index.html' else '')+'>',1)
 s=re.sub(r'<div class="announce">.*?</div>\s*</div>', '<div class="preview-notice"><div class="container"><span><b>DESIGN PREVIEW</b><span class="preview-notice-detail"> · Not the official booking site</span></span><a href="https://www.brilliantdancefestival.com/" target="_blank" rel="noopener">Official Festival site '+ARROW+'</a></div></div>',s,count=1,flags=re.S)
 s=s.replace('<script src="js/main.js" defer></script>','<script src="js/main.js" defer></script>\n<script src="js/preview.js" defer></script>')
 if '<script src="js/preview.js"' not in s:
  s=s.replace('</body>','<script src="js/preview.js" defer></script>\n</body>')
 if page.name=='index.html':
  s=re.sub(r'<section class="hero hero-art">.*?</section>',lambda m:hero+weekend,s,count=1,flags=re.S)
  s=re.sub(r'<section class="section partner-section".*?</section>',lambda m:media,s,count=1,flags=re.S)
  s=re.sub(r'<section class="section " aria-labelledby="overview-title">.*?</section>','',s,count=1,flags=re.S)
  s=s.replace('<section class="section alt" aria-labelledby="why-title">','<section id="event-info" class="section alt" aria-labelledby="why-title">',1)
  s=s.replace('Focuses on creating an appreciative atmosphere for dancers and coaches.','Her goal is to give dancers and coaches a competition that treats their work with respect.')
  s=s.replace('<h2 id="why-title">Built around young dancers</h2>','<h2 id="why-title">Built for the next generation.</h2>')
 if page.name in ('camp.html','registration.html'):
  # Never send someone directly to a live tuition payment from this design preview.
  s=re.sub(r'https://brilliantdancesport\.squarespace\.com/pay-link/[^"\s]+','https://www.brilliantdancefestival.com/registration.html',s)
  s=re.sub(r'>Pay (\$[\d]+)',r'>Official registration · \1',s)
 if page.name=='camp.html':
  # Keep camp tuition distinct from both optional media products.
  s=s.replace('Book Camp Round Videos · Jan 8–9','Book Two-Day Media Coverage · $300')
  s=s.replace('href="https://www.dssight.com/brilliant-camp"','href="https://www.dssight.com/brilliant-camp?package=coverage#bc-book-wrap"')
  s=s.replace('id="main">','id="main">',1)
  s=re.sub(r'(<div class="partner-callout-text">.*?<p>)([^<]*)(</p></div>)',lambda m:m[1]+'Optional media, separate from camp tuition: $300 for private-lesson clips, coach photos and videos of every practice round you dance. <a href="https://www.dssight.com/brilliant-camp?package=rounds#bc-book-wrap" target="_blank" rel="noopener">$20 individual round videos</a> are available separately.'+m[3],s,count=1,flags=re.S)
 if page.name=='vendors.html':
  s=s.replace('DS.Sight films your dances. NZM Dance Photo captures your competition photos. Request a combined package for January 10.','Book January 10 videos with DS.Sight and request photos separately from NZM Dance Photo. Use the same dancer or couple name and email on both forms. Video and photos are paid for separately.')
  s=s.replace('View Video + Photo Packages','See How to Book Both')
 if page.name=='contact.html':
  s=s.replace('id="contact-form"','id="contact-preview"')
  s=s.replace('data-mailto="Dance@brilliantdancefestival.com"','')
  s=s.replace('>Send message</button>','>Try message form</button>').replace('>Send a message</h2>','>Try the contact form</h2>')
  s=s.replace('id="contact-preview"','id="contact-preview" method="dialog"')
 page.write_text(s)
