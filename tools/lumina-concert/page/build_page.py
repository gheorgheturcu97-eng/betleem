# Builds lumina.html (the page of the concert's visual theme) from the first version (lumina.orig.html): the dressed
# stage (velvet + voile), the text animation shown with Reverb's own module (kinetic.js, put inline), the plates as
# moving loops, one identity for the 11 songs, and the lights plan for the real rig. Run again after any change.
import re, os
D = os.path.dirname(os.path.abspath(__file__))
s = open(f'{D}/lumina.orig.html', encoding='utf8').read()
kin = open('/home/claude/betleem/apps/local-hub/public/kinetic.js', encoding='utf8').read()
kin = re.sub(r'^export (const|function)', r'\1', kin, flags=re.M)

def rep(a, b, count=1):
    global s
    assert a in s, a[:80]
    s = s.replace(a, b, count)

# ---- head: the font with all its weights (the words grow heavier as they arrive), new styles
rep("family=Playfair+Display:ital,wght@0,500;1,400;1,500&display=swap", "family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap")
rep("</style>", """
  /* what is new, as links into the page */
  .new{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px 26px}
  .new a{display:block;border-top:1px solid var(--line);padding-top:12px;color:var(--ink);text-decoration:none;min-width:0}
  .new a b{display:block;color:var(--gold);font-weight:600;margin-bottom:2px} .new a span{color:var(--mute);font-size:14.5px}
  .new a:focus-visible{outline:2px solid var(--gold);outline-offset:4px}
  .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:22px} .grid2 > *{min-width:0}
  .stack{position:relative} .stack img + img{position:absolute;inset:0;height:100%;opacity:0}
  .stack .s2{animation:sq2 12s ease-in-out infinite} .stack .s3{animation:sq3 12s ease-in-out infinite}
  @keyframes sq2{0%,15%{opacity:0}32%,76%{opacity:1}93%,100%{opacity:0}}
  @keyframes sq3{0%,42%{opacity:0}58%,66%{opacity:1}82%,100%{opacity:0}}
  @media (prefers-reduced-motion:reduce){ .stack img + img{animation:none} }
  /* the three screens, moving, with the words on the centre one */
  .ktrip{display:grid;grid-template-columns:1fr 2.1fr 1fr;gap:10px;align-items:center;background:#000;padding:10px;border-radius:12px}
  .ktrip > *{min-width:0}
  .kside,.kstage{position:relative;aspect-ratio:16/9;overflow:hidden;background:#05070c}
  .kside{border-radius:6px} .kstage{border-radius:8px;container-type:inline-size}
  .ktrip video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
  .kstage .shade{position:absolute;inset:0;background:rgba(0,0,0,.22)}
  .ktext{position:absolute;inset:9% 6%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;
    font:600 5.5cqw/1.26 var(--display);color:#fff6e6;text-shadow:0 .05em .26em rgba(0,0,0,.8)}
  .ktext.low{justify-content:flex-end} .ktext.high{justify-content:flex-start}
  @media (max-width:640px){ .ktrip{grid-template-columns:1fr 1fr} .ktrip .kstage{grid-column:1 / -1;order:-1} }
  .ctl{display:flex;flex-direction:column;gap:8px} .ctl > span{font:600 11.5px/1.3 var(--text);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
  .chips{display:flex;flex-wrap:wrap;gap:8px}
  .chip{font:600 13.5px/1 var(--text);color:var(--ink);background:transparent;border:1px solid var(--line);border-radius:999px;padding:10px 14px}
  .chip[aria-pressed="true"]{background:var(--gold);color:#1a1204;border-color:var(--gold)}
  .ghostbtn{background:transparent;color:var(--gold);border:1px solid var(--gold)}
  /* the three movements of the floor bars, drawn: velvet | voile | velvet */
  .rig{position:relative;display:grid;grid-template-columns:.42fr 2.2fr 1fr;gap:3px;height:210px;background:#000;border-radius:12px;padding:12px 12px 26px;overflow:hidden}
  .rig i{position:relative;display:block;border-radius:3px;overflow:hidden}
  .rig .vel{background:repeating-linear-gradient(90deg,#16040a 0 5px,#250811 5px 9px,#12030a 9px 13px)}
  .rig .voi{background:repeating-linear-gradient(90deg,#15171c 0 14px,#1b1e25 14px 22px)}
  .rig i::after{content:"";position:absolute;inset:0;opacity:.12;background:linear-gradient(0deg,var(--c,#ffb548) 0%,transparent 78%)}
  .rig .vel{--c:#d0381c} .rig .voi{--c:#ffc56b}
  .rig .scr{position:absolute;left:calc(12px + (100% - 24px)*.116 + 10px);right:calc(12px + (100% - 24px)*.276 + 10px);top:22px;height:92px;border:1px solid rgba(255,214,150,.35);border-radius:3px;
    font:600 11px/92px var(--text);letter-spacing:.2em;text-transform:uppercase;text-align:center;color:rgba(255,236,200,.6)}
  .rig .bar{position:absolute;bottom:9px;height:5px;border-radius:3px;background:var(--gold);opacity:.25}
  .rig .bL{left:12px;width:calc((100% - 24px)*.116)} .rig .bC{left:calc(12px + (100% - 24px)*.116 + 3px);width:calc((100% - 24px)*.608 - 3px)} .rig .bR{right:12px;width:calc((100% - 24px)*.276 - 3px)}
  .rig[data-m="val"] .zL::after,.rig[data-m="val"] .bL{animation:mA 12s ease-in-out infinite}
  .rig[data-m="val"] .zC::after,.rig[data-m="val"] .bC{animation:mB 12s ease-in-out infinite}
  .rig[data-m="val"] .zR::after,.rig[data-m="val"] .bR{animation:mC 12s ease-in-out infinite}
  @keyframes mA{0%,100%{opacity:1}25%{opacity:.35}50%{opacity:.15}75%{opacity:.35}}
  @keyframes mB{0%,100%{opacity:.35}25%{opacity:1}50%{opacity:.35}75%{opacity:1}}
  @keyframes mC{0%,100%{opacity:.15}25%{opacity:.35}50%{opacity:1}75%{opacity:.35}}
  .rig[data-m="centru"] .zL::after,.rig[data-m="centru"] .zR::after,.rig[data-m="centru"] .bL,.rig[data-m="centru"] .bR{animation:mS 12s ease-in-out infinite}
  .rig[data-m="centru"] .zC::after,.rig[data-m="centru"] .bC{animation:mM 12s ease-in-out infinite}
  .rig[data-m="centru"] .voi{--c:#fff0d2}
  @keyframes mS{0%,8%{opacity:.7}33%{opacity:.25}58%,80%{opacity:0}100%{opacity:.7}}
  @keyframes mM{0%,8%{opacity:.7}33%{opacity:.85}58%,80%{opacity:1}100%{opacity:.7}}
  .rig[data-m="resp"] i::after,.rig[data-m="resp"] .bar{animation:mR 7s ease-in-out infinite}
  @keyframes mR{0%,100%{opacity:.45}50%{opacity:1}}
  @media (prefers-reduced-motion:reduce){ .rig i::after,.rig .bar{animation:none!important;opacity:.7} }
  details{border:1px solid var(--line);border-radius:12px;overflow:hidden} details + details{margin-top:10px}
  summary{cursor:pointer;padding:14px 16px;font-weight:600} summary:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
  details .tbl{border:0;border-top:1px solid var(--line);border-radius:0}
  .sw{display:inline-block;width:.9em;height:.9em;border-radius:50%;vertical-align:-.08em;margin-right:.5em;border:1px solid rgba(255,255,255,.25)}
  .songs{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px 26px} .songs li{border-top:1px solid rgba(255,255,255,.07);padding-top:10px;min-width:0}
  .songs b{font-weight:600} .songs small{display:block;color:var(--mute);font-size:14px} .songs em{font-style:normal;color:var(--gold);font-size:12px;letter-spacing:.14em;text-transform:uppercase}
</style>""")

# ---- header
rep('<p class="kick">Betleem · Crăciun 2026 · propunere vizuală, etapa 1</p>', '<p class="kick">Betleem · Crăciun 2026 · tema vizuală a concertului · 5 decembrie</p>')
i = s.index('  <figure>\n    <img src="img/sala-slava.jpg"'); j = s.index('</figure>', i) + len('</figure>')
hero = """  <figure>
    <img src="img/scena-slava.jpg" alt="Sala la refrenul final: în centru un voal alb din tavan până jos, luminat auriu de jos, cu proiecția în partea de sus; de o parte și de alta catifea burgund; ecranele laterale continuă razele" width="1600" height="826">
    <figcaption>Refrenul final, pe poza ta cu sala, cu scena cum mi-ai descris-o: catifea burgund din tavan până jos și voal alb acolo unde se proiectează. Toate cadrele din pagină sunt simulări.</figcaption>
  </figure>

  <nav class="new" aria-label="Ce e nou">
    <a href="#scena"><b>Scena: catifea și voal</b><span>Ce fac cele două pânze cu lumina și cum ajută ecranul.</span></a>
    <a href="#text"><b>Textul animat</b><span>Opt feluri de a aduce cuvintele, același limbaj. De încercat aici.</span></a>
    <a href="#identitate"><b>O singură identitate</b><span>Aceleași reguli pentru toate cele 11 piese.</span></a>
    <a href="#lumini"><b>Planul de lumini</b><span>Ce se salvează în pupitru și cele trei mișcări.</span></a>
  </nav>

  <section class="sec" id="scena">
    <h2>Scena: catifea burgund și voal alb</h2>
    <p class="note">Barele LED stau pe podea și luminează pânzele de jos în sus. Voalul alb ia orice culoare și duce culoarea ecranului până la podea. Catifeaua burgund aprinde auriul și roșul, dar înghite albastrul: noaptea se face pe voal, căldura pe catifea.</p>
    <div class="grid2">
      <figure><img src="img/scena-noapte.jpg" alt="Noapte: doar voalul e luminat, albastru închis; catifeaua nu se vede" width="1600" height="826" loading="lazy"><figcaption><b>Noapte.</b> Doar bara din centru, bleumarin. Catifeaua dispare în întuneric.</figcaption></figure>
      <figure><img src="img/scena-aur.jpg" alt="Aur: voalul auriu, catifeaua roșu-aurie pe ambele părți" width="1600" height="826" loading="lazy"><figcaption><b>Aur.</b> Toate trei barele. Voalul e auriu, catifeaua arde roșu-auriu.</figcaption></figure>
      <figure><div class="stack"><img src="img/scena-val1.jpg" alt="Val: lumina de jos trece de la bara din stânga la cea din centru, apoi la cea din dreapta" width="1600" height="826" loading="lazy"><img class="s2" src="img/scena-val2.jpg" alt="" width="1600" height="826" loading="lazy"><img class="s3" src="img/scena-val3.jpg" alt="" width="1600" height="826" loading="lazy"></div><figcaption><b>Val.</b> Lumina trece încet de la stânga la dreapta și înapoi: trei scene, cu trecerea de 3 secunde a pupitrului.</figcaption></figure>
      <figure><img src="img/scena-centru.jpg" alt="Doar centrul: voalul alb cald, lateralele stinse" width="1600" height="826" loading="lazy"><figcaption><b>Doar centrul.</b> Lumina s-a strâns sub ecran: strofă intimă, solist.</figcaption></figure>
    </div>
    <p class="note">Proiecția pe voal e mai moale decât pe un ecran: textul trebuie mai mare și mai gros, iar bara de sub voal stă la cel mult 60% cât sunt versuri pe ecran, ca să nu spele partea de jos a imaginii.</p>
  </section>

  <section class="sec" id="text">
    <h2>Textul animat</h2>
    <p class="note">Aici rulează chiar modulul pe care îl pun în Reverb. În sală nu e pornit: întâi îl vezi și îmi spui. Cuvintele sunt de probă (Ioan 1 și Luca 2, traducerea Cornilescu); versurile concertului rămân doar în Reverb.</p>
    <div class="ktrip">
      <div class="kside"><video id="kvL" muted loop playsinline preload="metadata"></video></div>
      <div class="kstage"><video id="kvC" muted loop playsinline preload="metadata"></video><div class="shade"></div><div class="ktext" id="ktext" aria-live="off"></div></div>
      <div class="kside"><video id="kvR" muted loop playsinline preload="metadata"></video></div>
    </div>
    <div class="ctl"><span>Secțiunea cântării</span><div class="chips" id="kSec" role="group" aria-label="Secțiunea cântării"></div></div>
    <div class="ctl"><span>Animația</span><div class="chips" id="kPre" role="group" aria-label="Animația"></div></div>
    <div class="ctl"><span>Cât de mult</span><div class="chips" id="kLvl" role="group" aria-label="Cât de mult"></div></div>
    <div class="row"><button id="kPlay">Redă din nou</button><button id="kTempo" class="ghostbtn" aria-pressed="false">În tempo: oprit</button><span class="note" id="kInfo"></span></div>
    <ul class="rules">
      <li><b>Aceeași semnătură</b>Toate cele opt folosesc aceeași curbă, aceeași direcție (cuvintele se așază de sus, cum coboară lumina) și aceleași câteva mișcări. Diferă doar cât și ce accentuează.</li>
      <li><b>Cuvintele-cheie</b>„Lumina”, „Emanuel”, „Mesia”, „Isus” se încălzesc spre auriu, la fel în toate piesele. Lista ține de tema concertului, nu de fiecare cântare.</li>
      <li><b>Cu muzica, cinstit</b>Cu tempo: cuvintele cad pe jumătăți de bătaie. Cu secțiunile de pe track: textul e gata în 60% din timpul slide-ului. Pe silabe doar dacă track-ul aduce timpii cuvintelor; nu inventez.</li>
      <li><b>Lizibil întâi</b>Fără tempo, orice slide e întreg în cel mult 2,6 secunde. Textul vechi pleacă mereu la fel, scurt. Scena și telefoanele trupei rămân fără animație.</li>
    </ul>
  </section>

  <section class="sec" id="identitate">
    <h2>O singură identitate pentru toate cele 11 piese</h2>
    <p class="note">Nu câte un stil pe piesă: un singur set de reguli, iar fiecare piesă alege doar cât de mult și ce tablou de poveste primește.</p>
    <ul class="rules">
      <li><b>Un font</b>Playfair Display peste tot, gros (600) ca să țină pe voal. Aceeași mărime, aceeași poziție: lumina sus, cuvintele jos.</li>
      <li><b>Trei culori</b><span class="sw" style="background:#fff6e6"></span>alb cald pentru text, <span class="sw" style="background:#e9b65a"></span>auriu champagne pentru lumină și cuvintele-cheie, <span class="sw" style="background:#0a1230"></span>bleumarin pentru noapte.</li>
      <li><b>Un drum</b>Seara începe în întuneric, se încălzește treptat, ajunge la Betleem în auriu și se termină luminoasă. Piesele nu pornesc fiecare de la zero.</li>
      <li><b>Ce are voie o piesă</b>Cât de mult (discret, normal, amplu), tabloul ei de poveste și cuvintele ei accentuate. Fontul, culorile și mișcările nu se schimbă.</li>
    </ul>
    <div class="tbl"><table>
      <thead><tr><th>Secțiune</th><th>Tablou pe ecrane</th><th>Text</th><th>Lumini (scena din pupitru)</th></tr></thead>
      <tbody>
        <tr><td>Intro, vorbit</td><td>Noapte</td><td>Cinematic minimal</td><td>Noapte · Vorbit</td></tr>
        <tr><td>Strofă</td><td>Raza</td><td>Cinematic minimal</td><td>Raza · Noapte + solist</td></tr>
        <tr><td>Pre-refren</td><td>Cortina</td><td>Descoperire</td><td>Zori</td></tr>
        <tr><td>Refren</td><td>Aur</td><td>Lumină aurie</td><td>Aur (+ Respirație)</td></tr>
        <tr><td>Bridge</td><td>Cer deschis</td><td>Bridge</td><td>Cer deschis (+ Spre centru, invers)</td></tr>
        <tr><td>Refren final</td><td>Slavă</td><td>Refren amplu</td><td>Slavă (+ Val)</td></tr>
        <tr><td>Final</td><td>Pace</td><td>Respirație</td><td>Pace</td></tr>
      </tbody>
    </table></div>
    <ol class="songs">
      <li><b>1 · Veniți să ne-nchinăm Lui</b><small>Betleem la strofă, Aur la refren.</small><em>normal</em></li>
      <li><b>2 · Tu-mi ești Lumina</b><small>Începe în Noapte; lumina vine abia la refren.</small><em>discret → normal</em></li>
      <li><b>3 · Why God</b><small>Rămâne în albastru și gheață; auriul apare doar la final.</small><em>discret</em></li>
      <li><b>4 · Lumina lumii</b><small>Raza, apoi Cortina la pre-refren, Aur la refren.</small><em>discret → normal</em></li>
      <li><b>5 · Lumina lumii (Revers)</b><small>Val: panglica de lumină peste cele trei ecrane.</small><em>amplu</em></li>
      <li><b>6 · O, cine este acest copil</b><small>Ieslea, tot timpul. Doar centrul luminat.</small><em>discret</em></li>
      <li><b>7 · Cum o piesă-n premieră</b><small>Cortina (cortina care se ridică), apoi Cer deschis.</small><em>normal</em></li>
      <li><b>8 · S-a născut Mesia Împărat</b><small>Betleem, apoi Aur; Val la refren.</small><em>amplu</em></li>
      <li><b>9 · Noel</b><small>Cer deschis la bridge, Slavă la ultimul refren.</small><em>normal → amplu</em></li>
      <li><b>10 · Peste pământ</b><small>Peste pământ: lumina răsare peste marginea lumii.</small><em>normal</em></li>
      <li><b>11 · Prințul păcii</b><small>Slavă, cu toată scena aprinsă.</small><em>amplu</em></li>
    </ol>
    <p class="note">E o propunere: spune-mi ce piesă vrei altfel. În Reverb va fi o singură „Temă a programului”, moștenită de toate momentele, nu setări puse pe fiecare cântare.</p>
  </section>

  <section class="sec" id="miscare">
    <h2>Tablourile se mișcă</h2>
    <p class="note">Cele 11 tablouri sunt acum bucle video de 10 secunde, fără cusătură, câte una pentru fiecare ecran. Praful de lumină cade încet, stelele clipesc, razele respiră. Nimic brusc.</p>
    <div class="ktrip">
      <div class="kside"><video id="mvL" muted loop playsinline preload="none"></video></div>
      <div class="kstage"><video id="mvC" muted loop playsinline preload="none"></video></div>
      <div class="kside"><video id="mvR" muted loop playsinline preload="none"></video></div>
    </div>
    <div class="chips" id="mvPick" role="group" aria-label="Tabloul"></div>
  </section>"""
s = s[:i] + hero + s[j:]

rep('Fără verde, fără roșu, fără curcubeu.', 'Fără verde, fără curcubeu; roșul vine doar din catifeaua scenei.')
# ---- the seven states: the "ideal" lines spoke of fixtures the hall does not have
rep('<p class="note">Șapte stări, aceleași la toate cântările.', '<p class="note">Cadrele de mai jos sunt făcute înainte de catifea și voal; tablourile rămân aceleași. Șapte stări, aceleași la toate cântările.')
rep('Tavan auriu doar 15%, nișele și lemnul auriu 70%, capetele mobile alb cald pe scenă.', 'Scena „Aur”: voalul auriu, catifeaua chihlimbar la 80%, halogenele din față la 70%.')
rep('Tavan albastru 20%, nișele alb cald 50%, capetele mobile cu fascicul drept în jos.', 'Scena „Cer deschis”: voalul alb cald, catifeaua aurie la 70%, halogenele din față la 80%.')
rep('Tavan auriu 25%, nișele alb cald 80%, lemnul auriu 90%, capetele mobile în evantai.', 'Scena „Slavă”: voalul alb cald, catifeaua aurie, bara de sus spre oameni, toate halogenele.')

# ---- lights: the plan for the real rig
i = s.index('  <section class="sec">\n    <h2>Luminile: ce aș schimba pe scenă</h2>'); j = s.index('  <section class="ask">')
row = lambda cells: '<tr>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>'
b3 = [('3/1', '16', 'Întuneric', '0', '5', '5', '0', '0', '0', '0', '0'), ('3/2', '17', 'Noapte', '0', '5', '5', '0', 'noapte', '0', 'noapte 40%', '0'),
      ('3/3', '18', 'Noapte + solist', '0', '5', '6: 30 · 7: 60', '0', 'noapte', '0', '0', '0'), ('3/4', '19', 'Raza (doar centrul)', '0', '5', '7: 40', '0', 'gheață', '0', '0', '0'),
      ('3/5', '20', 'Zori', '0', '20', '6–7: 50', 'burgund 60%', 'auriu 60%', 'burgund 60%', 'chihlimbar 30%', '0'), ('3/6', '21', 'Aur', '0', '60', '70', 'chihlimbar 80%', 'auriu', 'chihlimbar 80%', 'chihlimbar 80%', '0'),
      ('3/7', '22', 'Cer deschis', '0', '70', '80', 'auriu 70%', 'alb cald', 'auriu 70%', 'auriu 70%', '0'), ('3/8', '23', 'Slavă (final)', '30', '100', '100', 'auriu', 'alb cald', 'auriu', 'auriu', 'alb cald 60%')]
b4 = [('4/1', '24', 'Pace', '0', '5', '6–7: 40', 'burgund 45%', 'chihlimbar 40%', 'burgund 45%', '0', '0'), ('4/2', '25', 'Betleem', '0', '5', '7: 50', 'chihlimbar 30%', 'noapte', 'chihlimbar 30%', 'noapte 40%', '0'),
      ('4/3', '26', 'Ieslea', '0', '5', '7: 60', '0', 'chihlimbar 60%', '0', '0', '0'), ('4/4', '27', 'Vorbit', '0', '5', '6–7: 80', '0', 'noapte 50%', '0', '0', '0'),
      ('4/5', '28', 'Predică', '40', '30', '100', 'burgund 35%', 'alb cald 30%', 'burgund 35%', '0', '0'), ('4/6', '29', 'Pantomimă', '0', '5', '5 și 8: 60', 'roșu 100 / 0 / 8', '0', 'roșu 100 / 0 / 8', '0', '0'),
      ('4/7', '30', 'Aplauze / ieșire', '100', '40', '40', 'auriu 60%', 'auriu 60%', 'auriu 60%', '0', '0'), ('4/8', '31', 'Primire', '80', '5', '5', 'burgund 50%', 'auriu 40%', 'burgund 50%', '0', '0')]
b5 = [('5/1', '32', 'Val 1 · stânga', 'auriu', 'auriu 35%', 'auriu 15%', 'chihlimbar 50%'), ('5/2', '33', 'Val 2 · centru', 'auriu 35%', 'auriu', 'auriu 35%', 'chihlimbar 50%'),
      ('5/3', '34', 'Val 3 · dreapta', 'auriu 15%', 'auriu 35%', 'auriu', 'chihlimbar 50%'), ('5/4', '35', 'Spre centru 1 · larg', 'auriu 70%', 'auriu 70%', 'auriu 70%', 'chihlimbar 50%'),
      ('5/5', '36', 'Spre centru 2', 'auriu 25%', 'auriu 85%', 'auriu 25%', 'chihlimbar 25%'), ('5/6', '37', 'Spre centru 3 · doar centrul', '0', 'alb cald', '0', '0'),
      ('5/7', '38', 'Respirație · jos', 'auriu 45%', 'auriu 45%', 'auriu 45%', 'chihlimbar 30%'), ('5/8', '39', 'Respirație · sus', 'auriu', 'auriu', 'auriu', 'chihlimbar 60%')]
H8 = '<thead><tr><th>B/S</th><th>Nota</th><th>Nume</th><th>Sala (1)</th><th>Fundal (3–4)</th><th>Față (5–8)</th><th>Stânga</th><th>Centru (voal)</th><th>Dreapta</th><th>Tobe</th><th>Sus</th></tr></thead>'
lights = f"""  <section class="sec" id="lumini">
    <h2>Planul de lumini</h2>
    <p class="note">Făcut pe ce aveți: bare LED doar roșu / verde / albastru, halogene pe dimmere, pupitrul Eurolite cu o singură scenă odată și un singur FADE (rămâne la 3 secunde). Fără fum și fără capete mobile, „razele” există doar pe ecran și pe pânze. De aceea mișcările sunt valuri lente, nu clipiri.</p>
    <h3>1. O singură schimbare: trei adrese în loc de una</h3>
    <p class="note">Azi toate barele au adresa 017 și fac aceeași culoare. Ca lumina să meargă de la stânga la dreapta sau să se strângă în centru, cele trei bare de jos primesc adrese diferite (din meniul fiecărei bare, mod 3 canale).</p>
    <div class="tbl"><table>
      <thead><tr><th>Bara</th><th>Ce luminează</th><th>Adresă</th><th>Buton</th></tr></thead>
      <tbody>
        <tr><td>Stânga (jos)</td><td>catifeaua din stânga</td><td>017</td><td>Scanner 2</td></tr>
        <tr><td>Centru (jos, sub ecran)</td><td>voalul alb</td><td>033</td><td>Scanner 3</td></tr>
        <tr><td>Dreapta (jos)</td><td>catifeaua din dreapta</td><td>049</td><td>Scanner 4</td></tr>
        <tr><td>Tobe</td><td>camera de tobe</td><td>065</td><td>Scanner 5</td></tr>
        <tr><td>Sus (la proiector)</td><td>peste capete, doar la final</td><td>081</td><td>Scanner 6</td></tr>
        <tr><td>Halogene</td><td>oamenii și sala (neschimbat)</td><td>001</td><td>Scanner 1</td></tr>
      </tbody>
    </table></div>
    <p class="note">Scenele de duminică (Bank 1–2) au fost salvate cu toate barele pe Scanner 2: după schimbare aprind doar bara din stânga. Ori le salvezi din nou cu Scanner 2–6 apăsate împreună, ori schimbi adresele abia în săptămâna concertului. Fără schimbare rămân culorile (toate barele la fel) și mișcarea stânga → dreapta doar cu halogenele din față, în alb cald.</p>
    <h3>2. Culorile (fadere R / G / B, în %)</h3>
    <div class="tbl"><table>
      <thead><tr><th>Culoare</th><th>R / G / B</th><th>Unde arată bine</th></tr></thead>
      <tbody>
        <tr><td><span class="sw" style="background:#0a1a73"></span>Noapte</td><td>0 / 6 / 45</td><td>pe voal; pe catifea nu se vede</td></tr>
        <tr><td><span class="sw" style="background:#5f7fe0"></span>Gheață</td><td>12 / 22 / 50</td><td>pe voal, la „rază”</td></tr>
        <tr><td><span class="sw" style="background:#8c0010"></span>Burgund</td><td>55 / 0 / 6</td><td>pe catifea: o face să ardă mocnit</td></tr>
        <tr><td><span class="sw" style="background:#ff5a00"></span>Chihlimbar</td><td>100 / 35 / 0</td><td>pe catifea și pe voal</td></tr>
        <tr><td><span class="sw" style="background:#ff8c1f"></span>Auriu champagne</td><td>100 / 55 / 12</td><td>pe voal; pe catifea iese roșu-auriu</td></tr>
        <tr><td><span class="sw" style="background:#ffb24d"></span>Alb cald</td><td>100 / 70 / 30</td><td>pe voal, la momentele de vârf</td></tr>
      </tbody>
    </table></div>
    <p class="note">„Auriu 60%” înseamnă cele trei fadere înmulțite cu 0,6 (60 / 33 / 7). Valorile se potrivesc din ochi pe pânze. Halogenele: „5” înseamnă preîncălzire.</p>
    <h3>3. Scenele de salvat în pupitru</h3>
    <p class="note">Bank 1–2 rămân scenele de duminică. Concertul primește Bank 3–5. Reverb le pornește cu nota MIDI din tabel.</p>
    <details open><summary>Bank 3: tablourile</summary><div class="tbl"><table>{H8}<tbody>{''.join(row(r) for r in b3)}</tbody></table></div></details>
    <details><summary>Bank 4: tablourile liniștite și oamenii</summary><div class="tbl"><table>{H8}<tbody>{''.join(row(r) for r in b4)}</tbody></table></div></details>
    <details><summary>Bank 5: mișcarea (Sala 0 · Fundal 50 · Față 60 în toate)</summary><div class="tbl"><table><thead><tr><th>B/S</th><th>Nota</th><th>Nume</th><th>Stânga</th><th>Centru (voal)</th><th>Dreapta</th><th>Tobe</th></tr></thead><tbody>{''.join(row(r) for r in b5)}</tbody></table></div></details>
    <h3>4. Cele trei mișcări</h3>
    <div class="rig" id="rig" data-m="val" role="img" aria-label="Schema scenei: catifea, voal, catifea, cu barele de jos care se aprind pe rând">
      <i class="vel zL"></i><i class="voi zC"></i><i class="vel zR"></i>
      <span class="scr">ecran</span><span class="bar bL"></span><span class="bar bC"></span><span class="bar bR"></span>
    </div>
    <div class="chips" id="rigPick" role="group" aria-label="Mișcarea">
      <button class="chip" data-m="val" aria-pressed="true">Val, stânga → dreapta</button><button class="chip" data-m="centru" aria-pressed="false">Spre centru</button><button class="chip" data-m="resp" aria-pressed="false">Respirație</button>
    </div>
    <ul class="list">
      <li><b>Val.</b> 5/1 → 5/2 → 5/3 → 5/2. Pentru piesele cu energie: S-a născut Mesia, Prințul păcii, Peste pământ.</li>
      <li><b>Spre centru.</b> 5/4 → 5/5 → 5/6: lumina se strânge sub ecran. Invers, se deschide: intrarea în refren sau în final.</li>
      <li><b>Respirație.</b> 5/7 ↔ 5/8, la două măsuri. Pentru refrene.</li>
      <li><b>Cum pornesc.</b> Azi, de pe pupitru: Chase 1, 2 și 3, cu viteza la vreo 4 secunde pe pas; Reverb le pornește cu „Joc 1–3”. În tempo, Reverb știe acum doar două scene care alternează (bun pentru Respirație); jocul în trei pași îl adaug.</li>
    </ul>
    <h3>5. Ce să nu facă luminile</h3>
    <ul class="list">
      <li><b>Bara de sub voal:</b> cel mult 60% cât sunt versuri pe ecran; la 100% doar la Cer deschis, Slavă sau între piese.</li>
      <li><b>Halogenele din față</b> nu bat în voal. „Fundal” peste 40% doar în scenele luminoase. Sala rămâne la 0 tot programul.</li>
      <li><b>Voalul</b> cât mai întins (o bară sau o greutate jos): cutele strâmbă literele.</li>
    </ul>
  </section>

"""
s = s[:i] + lights + s[j:]

# ---- what I need from him now
i = s.index('  <section class="ask">'); j = s.index('</section>', i) + len('</section>')
s = s[:i] + """  <section class="ask">
    <h2>Ce am nevoie de la tine</h2>
    <ol>
      <li><b>Textul.</b> Care dintre cele opt animații rămân și care ți se par prea mult? Fontul (Playfair Display) e bun?</li>
      <li><b>Barele.</b> Pot primi adrese separate? Și unde stă fiecare față de catifea și voal?</li>
      <li><b>Voalul.</b> Când e pus, proiectăm tabloul „Noapte” cu un rând de text. Dacă se pierde, fac tablourile din centru mai luminoase.</li>
      <li><b>Cuvintele-cheie.</b> „Lumina”, „Emanuel”, „Mesia”, „Isus”: adaugi sau scoți ceva?</li>
    </ol>
    <p class="note">Buclele video sunt deja în Fundaluri, pe calculatorul de la biserică („Lumina 01 … 11”). Programul concertului e gol de fundaluri și lumini, cum ai cerut: tema o pun peste el după ce îmi răspunzi.</p>
  </section>""" + s[j:]

# ---- script: the text demo (Reverb's module inline), the moving plates, the movements
i = s.rindex('<script>'); j = s.rindex('</script>') + len('</script>')
old_script = s[i:j]
script = old_script + """
<script type="module">
""" + kin + r"""
// ---- the demo: the three screens moving, the words of one slide brought in by Reverb's own module
const $ = id => document.getElementById(id);
const KEYWORDS = ['Lumina', 'lumina', 'Emanuel', 'Mesia', 'Isus', 'viața', 'Slavă', 'pace', 'Cuvântul'];
const SEC = [
  { id: 'verse', label: 'Strofă', plate: 'raza', preset: 'CINEMATIC_MINIMAL', pos: 'low', lines: ['Lumina luminează în întuneric,', 'și întunericul n-a biruit-o.'] },
  { id: 'pre', label: 'Pre-refren', plate: 'cortina', preset: 'HEAVENLY_REVEAL', pos: 'low', lines: ['În El era viața,', 'și viața era lumina oamenilor.'] },
  { id: 'chorus', label: 'Refren', plate: 'aur', preset: 'GOLDEN_LIGHT', pos: 'low', lines: ['Slavă lui Dumnezeu în locurile preaînalte', 'și pace pe pământ'] },
  { id: 'bridge', label: 'Bridge', plate: 'cer-deschis', preset: 'DRAMATIC_BRIDGE', pos: 'low', lines: ['Și Cuvântul S-a făcut trup', 'și a locuit printre noi'] },
  { id: 'final', label: 'Refren final', plate: 'slava', preset: 'EPIC_CHORUS', pos: 'low', lines: ['Lumina a coborât în lume'] },
  { id: 'title', label: 'Titlu', plate: 'noapte', preset: 'TYPEWRITER_ELEGANT', pos: '', lines: ['Lumina a coborât în lume'] },
];
const st = { sec: SEC[0], preset: SEC[0].preset, level: 'normal', tempo: false, run: null };
const vids = (pre, plate) => { for (const [k, sfx] of [['L', 'l'], ['C', 'c'], ['R', 'r']]) { const v = $(pre + k), src = `v/${plate}-${sfx}.mp4`;
  if (v.dataset.p !== src) { v.dataset.p = src; v.poster = `v/${plate}-${sfx}.jpg`; v.src = src; } v.play().catch(() => {}); } };
const posters = (pre, plate) => { for (const [k, sfx] of [['L', 'l'], ['C', 'c'], ['R', 'r']]) $(pre + k).poster = `v/${plate}-${sfx}.jpg`; };
const chip = (box, list, cur, pick) => { box.replaceChildren(...list.map(([id, label]) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', id === cur());
  b.addEventListener('click', () => { pick(id); [...box.children].forEach(x => x.setAttribute('aria-pressed', x === b)); }); return b; })); };
function play() {
  const t = $('ktext'); st.run?.cancel();
  document.querySelectorAll('.ktext.kghost').forEach(g => g.remove());
  if (t.textContent.trim()) { const g = t.cloneNode(true); g.removeAttribute('id'); g.classList.add('kghost'); t.after(g); leave(g).finished.then(() => g.remove(), () => g.remove()); }
  t.className = 'ktext ' + (st.sec.pos || '');
  t.replaceChildren(...st.sec.lines.flatMap((l, i) => i ? [document.createElement('br'), document.createTextNode(l)] : [document.createTextNode(l)]));
  const beat = st.tempo ? 60000 / 90 : 0;
  st.run = enter(t, st.preset, { level: LEVELS[st.level], keywords: KEYWORDS, beat });
  const p = st.run.plan, what = { line: 'rând cu rând', word: 'cuvânt cu cuvânt', letter: 'literă cu literă' }[p.unit];
  $('kInfo').textContent = `${PRESETS[st.preset].label}: ${what}, tot textul e pe ecran în ${(p.span / 1000).toFixed(1).replace('.', ',')} s${st.tempo ? ' (90 BPM)' : ''}.`;
}
chip($('kSec'), SEC.map(x => [x.id, x.label]), () => st.sec.id, id => { st.sec = SEC.find(x => x.id === id); st.preset = st.sec.preset; vids('kv', st.sec.plate);
  [...$('kPre').children].forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(PRESETS)[i] === st.preset)); play(); });
chip($('kPre'), Object.entries(PRESETS).map(([k, p]) => [k, p.label]), () => st.preset, id => { st.preset = id; play(); });
chip($('kLvl'), [['discret', 'Discret'], ['normal', 'Normal'], ['amplu', 'Amplu']], () => st.level, id => { st.level = id; play(); });
$('kPlay').addEventListener('click', play);
$('kTempo').addEventListener('click', e => { st.tempo = !st.tempo; e.currentTarget.textContent = 'În tempo: ' + (st.tempo ? '90 BPM' : 'oprit'); e.currentTarget.setAttribute('aria-pressed', st.tempo); play(); });
vids('kv', st.sec.plate);
let seen = false; new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && !seen) { seen = true; (document.fonts?.ready || Promise.resolve()).then(play); } }, { threshold: 0.4 }).observe($('ktext'));

// ---- the eleven plates, moving
const PLATES = [['noapte', 'Noapte'], ['raza', 'Raza'], ['cortina', 'Cortina'], ['aur', 'Aur'], ['cer-deschis', 'Cer deschis'], ['slava', 'Slavă'], ['pace', 'Pace'], ['betleem', 'Betleem'], ['ieslea', 'Ieslea'], ['peste-pamant', 'Peste pământ'], ['val', 'Val']];
let mv = 'aur', mvOn = false; posters('mv', mv);
chip($('mvPick'), PLATES, () => mv, id => { mv = id; mvOn = true; vids('mv', mv); });
new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && !mvOn) { mvOn = true; vids('mv', mv); } }, { threshold: 0.3 }).observe($('mvC'));

// ---- the three movements of the floor bars
$('rigPick').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; $('rig').dataset.m = b.dataset.m; [...$('rigPick').children].forEach(x => x.setAttribute('aria-pressed', x === b)); });
</script>"""
s = s[:i] + script + s[j:]
# only the plates whose small films exist (a plate still rendering is left out until the next build)
import json as _j
_all = [['noapte', 'Noapte'], ['raza', 'Raza'], ['cortina', 'Cortina'], ['aur', 'Aur'], ['cer-deschis', 'Cer deschis'], ['slava', 'Slavă'], ['pace', 'Pace'], ['betleem', 'Betleem'], ['ieslea', 'Ieslea'], ['peste-pamant', 'Peste pământ'], ['val', 'Val']]
_have = [x for x in _all if all(os.path.exists(f'{D}/v/{x[0]}-{k}.mp4') for k in 'clr')]
_old = "const PLATES = [['noapte', 'Noapte'], ['raza', 'Raza'], ['cortina', 'Cortina'], ['aur', 'Aur'], ['cer-deschis', 'Cer deschis'], ['slava', 'Slavă'], ['pace', 'Pace'], ['betleem', 'Betleem'], ['ieslea', 'Ieslea'], ['peste-pamant', 'Peste pământ'], ['val', 'Val']];"
assert _old in s
s = s.replace(_old, 'const PLATES = ' + _j.dumps(_have, ensure_ascii=False) + ';')
print('tablouri în pagină:', len(_have))
open(f'{D}/lumina.html', 'w', encoding='utf8').write(s)
print('pagina', len(s), 'octeți')
