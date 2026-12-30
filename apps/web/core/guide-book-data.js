// 📖 Ghidul complet Reverb, conținutul (22 Dec 2026). Fiecare zonă a aplicației e un capitol; fiecare parte a ecranului e o
// secțiune cu „la ce ajută”; sub ea stau funcțiile ei. Funcțiile calculatorului vin din harta aplicației (manual.js: fiecare
// rând are z = 'capitol.secțiune'), ca ghidul să nu rămână în urmă când se adaugă o funcție. Ce e scris aici de mână sunt
// explicațiile zonelor, pașii și tot ce ține de telefon și de pornirea unei biserici noi.
// Același fișier pe calculator, în Reverb online (apps/web/core) și pe pagina publică ghid.html.
//   bookWith(MANUAL, 'computer' | 'phone' | 'web') → cartea gata de arătat (guide-book.js)
// Reguli: fără nume de persoane, fără chei sau adrese private; doar ce există în aplicație.

const LEAD = 'liderii', COORD = 'coordonatorii';

export const BOOK = [
  // ───────────────────────────────────────────────────────────────── 1. Începe aici
  { id: 'incepe', icon: '🧭', title: 'Începe aici', sub: 'ideea aplicației și cele patru zone',
    lead: 'Reverb ține într-un singur loc tot serviciul bisericii: cine slujește și ce se cântă, versurile de pe ecrane, track-urile trupei și luminile. Calculatorul din sală merge și fără internet; telefoanele echipei se leagă de el prin Reverb online.',
    tour: 'general', ptour: 'general',
    sections: [
      { id: 'idee', title: 'Cum e gândit', lead: 'Un singur program al serviciului, văzut din patru locuri. Ce schimbi într-un loc apare în celelalte.',
        steps: [
          'Planificare: în timpul săptămânii alegi cântările, pui oamenii pe posturi și ei răspund de pe telefon dacă pot.',
          'Proiecție: duminica, programul e în stânga, slide-urile momentului ales sunt la mijloc și un clic le pune pe ecran.',
          'MD & Track: track-urile, click-ul și tonul trupei; versurile pot merge singure după track.',
          'Lumini: fiecare moment sau secțiune are scena ei, aprinsă singură când ajunge pe ecran.',
          'Telefonul: fiecare om intră cu linkul lui personal, fără parolă, și vede doar ce îl privește.',
        ] },
      { id: 'zone', title: 'Cele patru zone', lead: 'Zona o schimbi din bara de sus. Fiecare zonă arată doar butoanele ei, ca ecranul să rămână curat.', items: [] },
      { id: 'duminica', title: 'O duminică, de la cap la coadă', lead: 'Drumul cel mai scurt, pentru cine stă prima dată la calculator.',
        steps: [
          'Deschide Reverb și alege Proiecție. Programul de azi e în stânga (vine din Planificare).',
          'Apasă ✓ „Duminica e gata?” din bara de sus: îți spune ce lipsește (versuri, fundaluri, track-uri).',
          'Verifică sus ce vede sala (SALĂ) și scena (SCENĂ). Dacă monitoarele nu sunt puse bine, le alegi din bara monitoarelor.',
          'Alege primul moment din program cu un clic. Slide-urile lui apar la mijloc.',
          'Apasă pe un slide: e pe ecran. Săgeata dreapta sau telecomanda trece la următorul.',
          'Un verset cerut pe loc: în dreapta, Biblia, scrii „Ioan 3:16” și Enter.',
          'Ceva nu e bine pe ecran: Esc golește ecranele. Încă o dată și revine ce era.',
          'La final nu ai nimic de salvat: totul se ține minte singur.',
        ] },
      { id: 'ajutor', title: 'Când nu găsești ceva', lead: 'Nu trebuie să ții minte unde e fiecare buton.', items: [
        { t: 'Ghidul acesta', what: 'Îl deschizi oricând. Caută sus un cuvânt („fundal”, „ton”, „QR”) și ajungi la locul lui. La multe rânduri, „Arată-mi în aplicație” deschide locul și îl luminează.', where: 'Calculator: Ajutor → Ghidul aplicației. Telefon: butonul „Ghid” din colțul de sus.' },
      ] },
    ] },

  // ───────────────────────────────────────────────────────────────── 2. Biserică nouă
  { id: 'nou', icon: '⛪', title: 'Biserică nouă: de la zero', sub: 'descărcare, conturi, telefoane, acces de acasă',
    lead: 'Pașii pentru o biserică ce primește Reverb acum. Aplicația e a ei: programul, oamenii și cântările rămân pe calculatorul ei. Nu vede nimic de la biserica de la care a primit-o.',
    sections: [
      { id: 'primesti', title: '1. Primești aplicația', lead: 'Aplicația de calculator e tot ce îți trebuie pentru proiecție. Nu cere cont și merge fără internet.',
        steps: [
          'Descarci Reverb.dmg de la app.reverbw.com/descarca.html, sau îl primești ca fișier de la cel care ți-a recomandat Reverb.',
          'Deschizi Reverb.dmg și tragi Reverb în dosarul Aplicații.',
          'Prima deschidere, o singură dată: macOS spune că nu poate verifica aplicația. Deschizi Setări sistem → Confidențialitate și securitate, cobori până jos și apeși „Deschide oricum”.',
          'Pe primul ecran apeși „Nu am cod, pornesc o biserică nouă”, apoi scrii numele bisericii și localitatea. Dacă biserica ta folosește deja Reverb, scrii în schimb codul ei și numele tău, iar un coordonator apasă „Permite” pe telefon.',
          'Ghidul pornește singur și îți arată pe rând locurile principale.',
        ],
        items: [
          { t: 'Pe ce calculator merge', what: 'Aplicația gata de descărcat e pentru Mac cu procesor Apple (M1 sau mai nou). Pentru Windows și Linux nu există încă un instalator gata făcut: se pot porni doar cu ajutorul celui care ți-a dat Reverb.' },
          { t: 'Ce vine cu aplicația', what: 'Câteva zeci de fundaluri (poze și filme) și Biblia în trei traduceri: Cornilescu (VDC), KJV și WEB. Nu vine nicio cântare: biblioteca e a fiecărei biserici.' },
          { t: 'Unde stau datele bisericii', what: 'În dosarul Documente → Betleem de pe acel calculator: programele, cântările, fundalurile, setările. Nimic nu pleacă pe internet până nu legi calculatorul de Reverb online. O copie a dosarului e o copie de siguranță a întregii biserici.' },
          { t: 'PIN-urile', what: 'La prima pornire Reverb face două PIN-uri la întâmplare: unul pentru operator și unul pentru lider. Telefoanele din sală le cer când se leagă de calculator.', where: 'Meniul Telefoane → „Adrese și PIN-uri…”' },
          { t: 'Actualizările', what: 'Vin singure, de pe internet, și se instalează la următoarea pornire, doar dacă sunt semnate. Nu ai nimic de făcut.' },
        ] },
      { id: 'cantari', title: '2. Cântările', lead: 'Ai trei drumuri; le poți folosi pe toate.', items: [
        { t: 'Primești cântările altei biserici', what: 'Biserica de la care ai primit Reverb îți poate da cântările ei într-un fișier („Cantari … .json”). Are doar titlul, autorul, tonul, textul și acordurile: fără track-uri, fără oameni, fără PIN-uri. Cântările pe care le ai deja nu se dublează.', how: ['La ei: ⚙ Setări → „Dă aplicația altor biserici” → „Salvează cântările într-un fișier”.', 'La tine: Proiecție → Cântări → Unelte → „Adaugă cântările altui Reverb…” și alegi fișierul.'] },
        { t: 'Aduci ce ai deja', what: 'Importă din ProPresenter, FreeShow, PowerPoint sau PDF.', where: 'Proiecție → Cântări → Unelte', show: { p: 'biblioteca' } },
        { t: 'Scrii sau lipești', what: '„＋ Cântare nouă”: scrii sau lipești textul; o linie goală înseamnă slide nou. Reverb îi poate căuta singur acordurile pe internet.', where: 'Proiecție → dreapta → ＋ Cântare nouă' },
        { t: 'Alte traduceri ale Bibliei', what: 'EDCR, NTR, NIV și altele se adaugă dintr-un fișier pe care îl are biserica. Nu se descarcă din aplicație.', where: '⚙ Setări → Traduceri Biblie' },
      ] },
      { id: 'ecrane', title: '3. Proiectorul și monitoarele', lead: 'Zece minute, o singură dată.',
        steps: [
          'Leagă proiectorul (și monitorul de scenă, dacă ai) la calculator și pornește Reverb.',
          'Proiecție → bara monitoarelor: alegi care monitor e Sala și care e Scena.',
          'Bara de sus → Ecrane: fontul și mărimea versurilor. „Model de test” te ajută să reglezi proiectorul; „Margini” ține versurile în cadru dacă proiectorul taie.',
          'Pune o cântare în program, apasă pe un slide și uită-te în sală cum se citește.',
          'Apasă ✓ „Duminica e gata?”: îți spune ce mai lipsește.',
        ] },
      { id: 'online', title: '4. Telefoanele echipei (Reverb online)', lead: 'Pentru proiecție poți sări peste acest pas. Reverb online e pentru echipă: fiecare om își vede programarea pe telefon, răspunde dacă poate, vede cântările cu acorduri și repetă acasă.',
        steps: [
          'Ceri celui care ți-a dat Reverb linkul tău de coordonator. El îți deschide biserica în Reverb online într-un minut și îți trimite linkul pe WhatsApp. O biserică nu se poate înscrie singură: așa nu intră oricine.',
          'Deschizi linkul pe telefon, o singură dată. De acum ești coordonatorul bisericii tale în Reverb online (app.reverbw.com).',
          'Pe calculatorul bisericii: ⚙ Setări → Reverb online. Apare un cod QR. Îl scanezi cu camera telefonului, apeși pe linkul care apare și, în Reverb online, pe numele bisericii. Calculatorul se leagă singur în câteva secunde.',
          'Fără cameră: în Reverb online, Planificare → „＋ Serviciu” → „Leagă calculatorul” îți arată un cod de 8 semne. Îl scrii pe calculator, în același loc, și apeși „Leagă”. De acum programul de pe calculator și cel de pe telefoane sunt unul singur.',
          'În Reverb online: Oameni → scrii numele omului, alegi rolul (Membru, Lider, Coordonator) și departamentele, apoi „Link nou” → „WhatsApp”. Fiecare om intră cu linkul lui.',
        ],
        items: [
          { t: 'Nu există e-mail și parolă', what: 'Nimeni nu își face cont. Linkul personal e cheia omului; cine are linkul intră ca el. Dacă se pierde un telefon, coordonatorul apasă „Link nou” pe rândul omului și cel vechi nu mai merge.' },
          { t: 'Laptopul de acasă al unui coordonator', what: 'Un al doilea calculator se leagă la fel: QR-ul de pe ecranul lui, scanat de coordonator, sau codul de 8 semne din Reverb online. Primul calculator legat e cel al bisericii; următoarele sunt laptopuri. Un calculator ține o singură biserică: dacă are deja datele alteia, Reverb te întreabă înainte să le amestece.', where: '⚙ Setări → Reverb online' },
        ] },
      { id: 'distanta', title: '5. Ce merge de acasă și ce merge doar în biserică', lead: 'Regula e simplă: ce ține de program și de cântări merge de oriunde; ce mișcă ecranele merge doar lângă calculatorul bisericii.', items: [
        { t: 'De oriunde, prin internet', what: 'Tot ce e în Reverb online: programarea și răspunsurile oamenilor, cântările cu acorduri, repetițiile cu track-uri, planificarea liderilor. Calculatorul bisericii nu trebuie să fie pornit; se pune la zi singur când pornește.' },
        { t: 'Doar pe Wi-Fi-ul bisericii', what: 'Mută slide-urile, Vezi slide-urile, Acorduri live, telecomanda, desfășurătorul scenei, luminile de pe telefon și MD & Track de pe telefon. Telefonul vorbește direct cu calculatorul bisericii, deci trebuie să fie pe aceeași rețea, iar calculatorul pornit.' },
        { t: 'Calculatorul bisericii, de acasă', what: 'Opțional. Cu un cont Tailscale al bisericii, voluntarii își pot vedea de acasă pagina personală, iar liderii pot deschide Planificarea de pe calculatorul bisericii (cu aplicația Tailscale pe telefon și PIN-ul de lider). Pornirea cere o comandă în Terminal, arătată în acel loc din Setări.', where: '⚙ Setări → „Acces de acasă și backup”' },
      ] },
      { id: 'conturi', title: '6. Ce conturi îți trebuie', lead: 'Pentru proiecție, niciunul. Restul sunt la alegere și se fac doar dacă folosești acel lucru.', items: [
        { t: 'Proiecție, Biblia, fundaluri, lumini, Ableton', what: 'Niciun cont. Linkurile YouTube puse pe ecran cer doar internet.' },
        { t: 'Reverb online (telefoanele echipei)', what: 'Niciun cont de făcut. Biserica ți-o deschide cel care ți-a dat Reverb; oamenii intră cu linkuri personale.' },
        { t: 'Tailscale', what: 'Doar dacă vrei să ajungi de acasă la calculatorul bisericii. Contul îl face biserica, la tailscale.com.', where: '⚙ Setări → „Acces de acasă și backup”' },
        { t: 'Planning Center', what: 'Doar dacă biserica îl folosește deja. Faci un „Personal Access Token” în contul Planning Center al bisericii; Reverb doar citește cântările și programele.', where: '⚙ Setări → Planning Center' },
        { t: 'Canva', what: 'Doar dacă vrei design-urile din Canva direct în program. Se face o integrare privată în contul Canva al bisericii; pașii sunt arătați în Setări.', where: '⚙ Setări → Canva' },
        { t: 'Asistentul', what: 'Merge pe calculator, fără cont, cu Ollama. La alegere, cu o cheie Claude a bisericii. Fundalurile făcute cu AI cer o cheie OpenAI.', where: 'Asistent → ⚙' },
      ] },
    ] },

  // ───────────────────────────────────────────────────────────────── 3. Proiecție
  { id: 'proiectie', icon: '▶', title: 'Proiecție', sub: 'programul, slide-urile, cântările, Biblia, fundalurile',
    lead: 'Zona de duminică. Ecranul e împărțit în cinci părți care stau mereu în același loc. Apasă pe o parte din schița de mai jos ca să vezi ce face.',
    tour: 'proiectie',
    map: { cols: '1fr 1.9fr 1.15fr', rows: 'auto 1fr 1.5fr 1fr', areas: [
      { label: 'Bara de sus', sub: 'ecran gol, mesaj, numărătoare, telefoane, ✓', area: '1 / 1 / 2 / 4', to: 'bara' },
      { label: 'Programul', sub: 'momentele, în ordine', area: '2 / 1 / 5 / 2', to: 'program' },
      { label: 'Ce vede sala și scena', sub: 'previzualizările și monitoarele', area: '2 / 2 / 3 / 3', to: 'ecran' },
      { label: 'Slide-urile', sub: 'un clic = pe ecran', area: '3 / 2 / 4 / 3', to: 'slides' },
      { label: 'Fundaluri · Props · Audio', sub: 'ce stă în spatele versurilor', area: '4 / 2 / 5 / 3', to: 'jos' },
      { label: 'Cântări · Biblia · Editor', sub: 'de unde iei conținutul', area: '2 / 3 / 5 / 4', to: 'dreapta' },
    ] },
    sections: [
      { id: 'program', title: 'Programul (stânga)', lead: 'Momentele serviciului, în ordine: cântări, rugăciuni, citiri, anunțuri, predica. De aici conduci tot serviciul: alegi momentul, iar slide-urile lui apar la mijloc.', items: [
        { t: 'Alegi un moment', what: 'Un clic alege momentul și îi arată slide-urile la mijloc. Nu pune nimic pe ecran, deci poți pregăti momentul următor cât altul e încă pe ecran.', where: 'Proiecție → Program → clic pe rând' },
        { t: 'Schimbi ordinea', what: 'Tragi un moment în sus sau în jos. Schimbarea ajunge și în Planificare și pe telefoanele echipei.', where: 'Proiecție → Program → tragi rândul' },
        { t: 'Alt program', what: 'Sus, deasupra momentelor, alegi programul: cel de azi, alt serviciu din Planificare sau unul nou. De acolo aduci și un program din Planning Center.', where: 'Proiecție → Program → numele programului, sus', show: { p: 'proiectie', g: '#progCur' } },
        { t: 'Media în program', what: '„Media” pune în program o poză, un film sau o prezentare (PowerPoint, PDF): fiecare pagină devine un slide.', where: 'Proiecție → Program → Media', show: { p: 'proiectie', g: '#importMedia' } },
        { t: 'Lumina, timpul și track-urile de pe rând', what: 'Pe fiecare rând vezi culoarea luminii, timpul și dacă are track-uri. Dublu-clic pe unul dintre ele deschide locul lui (Lumini, minutele, MD & Track). Un singur clic doar alege momentul, ca să nu sari din greșeală în altă zonă.', where: 'Proiecție → Program → dublu-clic pe lumina sau pe timpul rândului' },
      ] },
      { id: 'slides', title: 'Slide-urile (mijloc)', lead: 'Slide-urile momentului ales. Apeși pe unul și e pe ecran; săgețile sau telecomanda trec la următorul. Culoarea de sub slide arată secțiunea: strofă, refren, bridge.', items: [
        { t: 'Pui un slide pe ecran', what: 'Clic pe slide. Chenarul arată care e pe ecran acum. Săgeata dreapta = următorul, săgeata stânga = cel dinainte.', where: 'Proiecție → mijloc' },
        { t: 'Tonul și ordinea secțiunilor', what: 'La o cântare, deasupra slide-urilor: schimbi tonul și alegi în ce ordine se cântă secțiunile (strofă, refren, bridge), doar pentru acest program.', where: 'Proiecție → deasupra slide-urilor', show: { p: 'proiectie', g: '#arrRow' } },
        { t: 'Rândul de reglaje de sub slide-uri', what: 'Câte rânduri pe slide, mărimea și fontul, majuscule, slide-urile goale, tranziția, acordurile. Schimbă doar cântarea aleasă.', where: 'Proiecție → sub slide-uri', show: { p: 'proiectie', g: '#qLook' } },
        { t: 'Fundal doar pe un slide', what: 'Tragi un fundal din galerie peste un slide: îl primește doar acel slide. Așa poți construi o cântare, cu alt fundal la ultimul refren. Din panoul slide-ului (dublu-clic → Fundal) alegi dacă fundalul e pentru slide, pentru secțiune sau pentru toată cântarea.', where: 'Proiecție → tragi un fundal pe slide, sau dublu-clic pe slide → Fundal' },
      ] },
      { id: 'ecran', title: 'Ce vede sala și scena (sus)', lead: 'Două previzualizări care arată exact ce e acum pe proiector (SALĂ) și pe monitorul muzicienilor (SCENĂ). Lângă ele sunt butoanele de urgență: ecran gol, negru, fără text, logo.', items: [
        { t: 'Sală, Scenă sau amândouă', what: 'Alegi ce previzualizări vezi. Butonul „Proiector ↗” deschide fereastra sălii pe proiector, dacă nu s-a deschis singură.', where: 'Proiecție → sus, lângă previzualizări', show: { p: 'proiectie', g: '#screens' } },
        { t: 'Ce e acum pe ecrane', what: 'O bandă sub previzualizări spune în cuvinte ce e pe ecran acum: momentul, slide-ul, fundalul.', where: 'Proiecție → sub previzualizări', show: { p: 'proiectie', g: '#nowBar' } },
        { t: 'Monitoarele', what: 'Fiecare monitor legat la calculator și ce arată: Sala (versuri), Scena (pentru muzicieni), Laterale (fundal) sau nimic. Alegi și se mută pe loc.', where: 'Proiecție → bara monitoarelor, deasupra previzualizărilor', show: { p: 'monitoare' } },
      ] },
      { id: 'bara', title: 'Bara de sus', lead: 'Lucrurile de care ai nevoie repede, oriunde ai fi: un mesaj peste versuri, numărătoarea dinaintea serviciului, codul QR pentru telefoane, verificarea de dinainte de slujbă.', items: [
        { t: 'Zona în care lucrezi', what: 'Butonul cu numele zonei (Proiecție, MD & Track…) deschide ușile: de aici treci în altă zonă.', where: 'Bara de sus → numele zonei', show: { g: '#modeChip' } },
        { t: 'Mai mult (⋯)', what: 'Ce nu încape în bară: Logo pe ecran, Ascunde textul, numărătoarea, telefoanele, primite, scurtăturile și „Toate funcțiile”, care arată aplicația cu toate butoanele.', where: 'Bara de sus → ⋯', show: { g: '#bMore' } },
        { t: 'Asistentul', what: 'Îi scrii sau îi spui ce vrei („pune Ioan 3:16 pe ecran”, „unde schimb fontul?”). Ține apăsat ca să vorbești.', where: 'Bara de sus → ✦', show: { g: '#aiTop' } },
      ] },
      { id: 'dreapta', title: 'Cântări · Biblia · Editor (dreapta)', lead: 'De aici iei conținutul. Cauți o cântare după titlu sau după un vers și o pui în program cu ＋. La Biblia scrii referința și Enter o pune pe ecran. Editorul schimbă textul, acordurile și ordinea secțiunilor cântării alese.', items: [
        { t: 'Internet (caută versuri)', what: 'Dacă o cântare nu e în bibliotecă, o cauți pe internet și o aduci cu un clic. Cere internet.', where: 'Proiecție → dreapta → Internet' },
      ] },
      { id: 'jos', title: 'Fundaluri · Props · Audio (jos)', lead: 'Ce stă în spatele versurilor și peste ele. Fundalurile sunt poze, filme sau fundaluri vii; Props sunt lucruri care rămân peste orice slide (sigla, o bandă cu numele vorbitorului); Audio e muzica dinainte și de după serviciu.', items: [
        { t: 'Cele patru file de jos', what: 'Fundaluri (galeria), Lumini (scenele, dacă biserica folosește luminile), Audio (muzica dinainte și de după serviciu) și Props (ce stă peste orice slide).', where: 'Proiecție → jos → filele panoului', show: { p: 'proiectie', g: '#bgPanel' } },
      ] },
      { id: 'editor', title: 'Editorul slide-ului', lead: 'Dublu-clic pe un slide îl deschide. Aici schimbi doar acel slide din acest program: textul, locul casetei, straturile, stilul literelor. Cântarea din bibliotecă rămâne cum era.', items: [] },
    ] },

  // ───────────────────────────────────────────────────────────────── 4. Ecrane și aspect
  { id: 'ecrane', icon: '🖥', title: 'Ecrane și aspect', sub: 'fontul, mărimea, Looks, ecranele în plus',
    lead: 'Cum arată versurile pe fiecare ecran. Se reglează o dată și se ține minte; un Look schimbă tot aspectul dintr-un clic.',
    tour: 'ecrane',
    sections: [
      { id: 'text', title: 'Textul din sală și de pe scenă', lead: 'Fontul, mărimea, culorile și marginile versurilor. Sala și scena au fiecare setările ei: pe scenă muzicienii pot vedea acordurile, rândul următor și ceasul.', items: [] },
      { id: 'looks', title: 'Looks: tot aspectul dintr-un clic', lead: 'Un Look ține minte cum arată ecranul (text, fundal, Props, lumină). Faci câteva (Închinare, Predică, Anunțuri) și treci de la unul la altul cu un clic; un moment din program poate trece singur la Look-ul lui.', items: [] },
      { id: 'fundal', title: 'Reglajele fundalului', lead: 'Când versurile se citesc greu pe un fundal, nu schimbi fundalul: îl întuneci, îl încețoșezi sau îi pui o vignetă. Reglajele sunt aceleași pentru orice fundal.', items: [] },
      { id: 'alte', title: 'Ecrane în plus', lead: 'Pe lângă sală și scenă poți avea oricâte ecrane: holul cu anunțuri, un televizor fără fir, un perete LED, ieșirea pentru transmisia live. Fiecare poate avea aspectul și fundalul lui.', items: [] },
    ] },

  // ───────────────────────────────────────────────────────────────── 5. MD & Track
  { id: 'md', icon: '🎛', title: 'MD & Track', sub: 'track-uri, click, ton, mixer, Ableton',
    lead: 'Zona directorului muzical. Cântările din program care au track-uri apar aici în ordine. Pornești track-urile și click-ul, schimbi tonul și tempo-ul, sari la o secțiune, iar versurile pot merge singure după track.',
    tour: 'md',
    sections: [
      { id: 'cant', title: 'Pornit, oprit, click', lead: 'Butoanele de sus conduc cântarea aleasă.', items: [
        { t: 'Pornești și oprești track-urile', what: '▶ pornește track-urile cântării alese, ❚❚ le oprește (tasta Spațiu). ❚❚ oprește și click-ul; la ▶ pornesc împreună, pe bătaie.', where: 'MD & Track → butonul ▶ de sus', show: { p: 'md', g: '#tlPlay' } },
        { t: 'Click și tempo', what: 'Un clic pornește sau oprește click-ul. Dacă apeși în ritm de 3–4 ori, acela devine tempo-ul.', where: 'MD & Track → metronomul de sus', show: { p: 'md', g: '#metTop' } },
        { t: 'Primul slide pornește track-ul', what: 'Când primul slide al unei cântări cu track-uri ajunge pe ecran (de pe orice calculator sau telefon), track-urile ei pornesc de la început. Operatorul de la proiecție dă astfel și startul trupei.', where: 'MD & Track → ⋯ (Secțiunile cântării) → bifa „Primul slide pornește track-ul”', show: { p: 'md', g: '#slidePlay' } },
      ] },
      { id: 'track', title: 'Secțiuni, slide-uri și lumini pe timp', lead: 'Sub butoane vezi cântarea pe rânduri, pe timpul ei: secțiunile (strofă, refren), slide-urile și scenele de lumini. Ce e pus aici merge singur când cântă track-ul.', items: [
        { t: 'Auto', what: 'Reverb ascultă ghidul și vocea și pune singur secțiunile și slide-urile pe track. Tu doar verifici și corectezi.', where: 'MD & Track → Auto', show: { p: 'md', g: '#aiAuto' } },
      ] },
      { id: 'unelte', title: 'Voce, unelte și sunet', lead: 'Ce folosești mai rar: comenzile cu vocea, ieșirile plăcii de sunet, biblioteca de track-uri și verificarea calculatorului.', items: [
        { t: 'Comenzi cu vocea', what: 'Spui „refrenul”, „strofa doi”, „următoarea”, „tobele mai încet” și MD-ul conduce fără să atingă calculatorul.', where: 'MD & Track → microfonul', show: { p: 'md', g: '#mVoice' } },
        { t: 'Unelte', what: 'Cue-uri, biblioteca de track-uri, ieșirile plăcii de sunet (ce merge în sală și ce merge în căști), MIDI (pad, pedală) și verificarea calculatorului.', where: 'MD & Track → Unelte', show: { p: 'md', g: '#mTools' } },
        { t: 'Repetiții pe telefon', what: 'Trimite track-urile cântărilor din programele următoare, comprimate, în Reverb online. Echipa repetă acasă, pe telefon: fiecare grupă e un fader (Click, Guide, Trupa, Voci).', where: 'MD & Track → butonul „Pe telefon”', show: { p: 'md', g: '#repOpen' } },
      ] },
      { id: 'ableton', title: 'Ableton cântă track-urile', lead: 'Dacă trupa folosește un set Ableton Live, Reverb îl conduce: când schimbi momentul în program, Ableton sare la locatorul lui și pornește. Track-urile din MD & Track tac atunci pe acel calculator, ca să nu sune de două ori.',
        steps: [
          'În Ableton, o singură dată: Preferințe → Link, Tempo & MIDI → la intrarea aleasă bifezi Remote. Apoi MIDI Map (Cmd+M): clic pe un locator și apeși în Reverb butonul „Trimite” al momentului. La fel pentru Play și Stop. Închizi MIDI Map.',
          'Salvezi setul în Ableton.',
          'În Reverb: MD & Track → Ableton → bifezi „Pornit pe acest calculator” și alegi ieșirea MIDI (IAC pe același calculator, sau sesiunea de rețea când Ableton e pe alt calculator).',
          '„Citește setul Ableton (.als)” și alegi setul salvat: Reverb ia locatorii și nota fiecăruia și îi leagă de momentele din program după nume.',
          'Verifici lista: fiecare moment are locatorul lui. Unde numele diferă, alegi locatorul de mână din meniu.',
        ],
        items: [
          { t: 'Momentul care nu pornește', what: 'Dacă la un moment meniul arată „—”, el nu e legat de niciun locator și nu se trimite nimic. Se întâmplă când titlul din program și numele locatorului nu au niciun cuvânt comun. Alegi locatorul de mână; legătura rămâne și după ce recitești setul.', where: 'MD & Track → Ableton → rândul momentului' },
          { t: 'MIDI Map trebuie închis', what: 'Cât e deschis modul MIDI Map în Ableton, notele primite nu pornesc nimic, iar un locator selectat poate fi legat din greșeală de altă notă. Închide-l înainte de repetiție.', where: 'În Ableton: Cmd+M' },
          { t: 'Primul și ultimul slide', what: 'Cu bifa pusă, primul slide al momentului trimite locatorul și Play, iar ultimul slide trimite Stop. Operatorul de la proiecție conduce astfel și Ableton.', where: 'MD & Track → Ableton → „Primul slide: locator + ▶ Play · ultimul slide: ■ Stop”' },
        ] },
    ] },

  // ───────────────────────────────────────────────────────────────── 6. Lumini
  { id: 'lumini', icon: '💡', title: 'Lumini', sub: 'scenele, lumina fiecărui moment și a fiecărui slide',
    lead: 'Reverb aprinde scena potrivită când momentul ajunge pe ecran. Scenele sunt cele ale pupitrului de lumini (trimise prin MIDI) sau scene DMX făcute în Reverb. Omul de la lumini nu mai urmărește programul: îl pregătește o dată.',
    sections: [
      { id: 'scene', title: 'Scenele', lead: 'Fiecare scenă e un buton mare, cu culoarea ei. Un clic o aprinde pe loc; scena aprinsă are chenar.', items: [
        { t: 'Aprinzi o scenă de mână', what: 'Clic pe butonul scenei. Rămâne aprinsă până aprinzi alta sau până programul trece la un moment cu altă lumină.', where: 'Bara de sus → Lumini → butoanele scenelor', show: { p: 'lumini' } },
      ] },
      { id: 'program', title: 'Lumina pe program', lead: 'În stânga vezi programul, cu lumina fiecărui moment. O cântare se deschide pe secțiuni (strofă, refren, bridge), iar sub fiecare secțiune stau slide-urile ei, în ordinea în care se cântă.', items: [
        { t: 'Lumina unui moment', what: 'Alegi scena pentru tot momentul (rugăciune, predică, o cântare întreagă). Se aprinde când momentul ajunge pe ecran.', where: 'Lumini → rândul momentului' },
        { t: 'Lumina unei secțiuni', what: 'La o cântare, pui o scenă pe secțiune: toate refrenele o iau pe aceea. E lumina „generală” a secțiunii.', where: 'Lumini → cântarea → rândul secțiunii' },
        { t: 'Lumina unui singur slide', what: 'Pui o scenă pe un slide anume. Ea câștigă în fața luminii secțiunii, dar numai pe acel slide; la slide-ul următor revine lumina secțiunii.', where: 'Lumini → cântarea → rândul slide-ului', tip: 'Ordinea: lumina slide-ului, apoi a secțiunii, apoi a slide-ului de dinainte, apoi a momentului. Slide-urile care doar moștenesc lumina o arată estompat.' },
        { t: 'De la program direct la lumini', what: 'În Proiecție, dublu-clic pe culoarea luminii unui moment deschide Lumini chiar la acel moment.', where: 'Proiecție → Program → dublu-clic pe lumină' },
      ] },
      { id: 'sus', title: 'Comutatoarele și blackout-ul', lead: 'Dacă o lumină nu merge, aici te uiți întâi.', items: [] },
    ] },

  // ───────────────────────────────────────────────────────────────── 7. Planificare
  { id: 'plan', icon: '🗓', title: 'Planificare', sub: 'serviciile, echipele, liderii, evenimentele',
    lead: 'Locul în care se pregătește serviciul în timpul săptămânii și în care liderii conduc lucrarea: programele, oamenii pe posturi, obiectivele și întâlnirile. Ce e aici se vede și pe telefoanele echipei, prin Reverb online.',
    sections: [
      { id: 'servicii', title: 'Servicii și programe', lead: 'Fiecare serviciu are data, momentele lui (cântări, citiri, predica) și echipa. Faci serviciile lunii dintr-o apăsare, pui cântările și oamenii, iar ei răspund de pe telefon.', items: [
        { t: 'Lista serviciilor', what: 'În stânga, toate serviciile. „＋ 8 duminici” face dintr-o apăsare următoarele opt duminici; „＋ Alt serviciu” adaugă unul cu data lui (o seară de rugăciune, un eveniment).', where: 'Planificare → Servicii → coloana din stânga' },
        { t: 'Programul serviciului', what: 'La mijloc: titlul, data și starea (Ciornă sau Publicat). Dedesubt, momentele în ordine. Cauți o cântare și o adaugi, sau alegi alt fel de moment (rugăciune, predică, anunțuri). Sus vezi totalul minutelor și ora de final.', where: 'Planificare → Servicii → mijloc' },
        { t: 'Copiază din alt serviciu', what: 'Ia momentele unui serviciu trecut ca punct de plecare, în loc să o iei de la zero.', where: 'Planificare → Servicii → „Copiază din…”' },
        { t: 'Desfășurătorul (PDF)', what: 'PDF face desfășurătorul: programul așa cum îl citesc oamenii. Părțile sunt titluri, fiecare moment are un rând cu cine conduce, iar un moment doar de indicație („Stingem luminile”) apare mic, sub momentul dinaintea lui. De obicei încape pe o pagină.',
          how: ['Apeși PDF în capul programului.', 'Sus bifezi doar ce vrei în plus: Ore, Ton și structură (pentru trupă), Indicații pe echipe, Echipa, Acordurile cântărilor.', '„Salvează PDF / Tipărește”.'], where: 'Planificare → Servicii → PDF' },
        { t: 'QR și „Pune pe Live”', what: 'QR dă codul pentru birou. „▶ Pune pe Live” trimite programul în Proiecție, gata de duminică.', where: 'Planificare → Servicii → butoanele din capul programului' },
        { t: 'Echipa serviciului', what: 'În dreapta, posturile fiecărui departament și omul de pe fiecare. „Completează echipa” umple locurile libere ținând cont de cine nu poate; „Anunță echipa” trimite mesajul pe WhatsApp. Avertizările de sus arată ce nu e în regulă.', where: 'Planificare → Servicii → coloana din dreapta' },
        { t: 'Grila lunară', what: 'Un tabel cu oamenii și duminicile lunii: vezi cine slujește prea des și cine deloc.', where: 'Planificare → Grilă lunară' },
        { t: 'Cântările și categoriile', what: 'Toată biblioteca, cu categorii (etichete), căutare și ordonare. Bifezi mai multe cântări și le pui o categorie deodată. „Raport CCLI” face lista cântărilor folosite.', where: 'Planificare → Cântări' },
        { t: 'Planning Center', what: 'Ia cântările și programele din Planning Center, dacă biserica îl folosește. Reverb doar citește.', where: 'Planificare → Planning Center' },
        { t: 'Asistentul de planificare', what: 'Îi scrii sau îi spui ce vrei. Propune, cu motivul fiecărei propuneri, și pune în program doar după ce spui „da”.', where: 'Planificare → Asistent' },
      ] },
      { id: 'echipe', title: 'Echipe și voluntari', lead: 'Departamentele bisericii, posturile fiecăruia și oamenii care slujesc. Fiecare om primește linkul lui personal, cu care intră pe telefon.', items: [
        { t: 'Departamente și poziții', what: 'Fiecare departament (Închinare, Tehnic, Copii…) are pozițiile lui: voce, chitară, proiecție. Din ele se fac locurile fiecărui serviciu.', where: 'Planificare → Echipe → „Departamente și poziții” → ＋' },
        { t: 'Voluntarii', what: 'Oamenii care slujesc, cu departamentele și pozițiile lor. La fiecare om găsești linkul lui personal, pe care i-l trimiți pe WhatsApp.', where: 'Planificare → Echipe → Voluntari' },
      ] },
      { id: 'lideri', title: 'Lideri: planul și masa de lucru', who: LEAD, lead: 'Viziunea, planul anului, obiectivele, sarcinile și întâlnirile liderilor, într-un singur loc. Se vede doar cu PIN-ul de lider.', items: [] },
      { id: 'evenimente', title: 'Evenimente și invitați', who: LEAD, lead: 'Pentru un eveniment cu invitați: pe cine chemi, cine a răspuns, cine a venit și cu cine ții legătura după.', items: [] },
      { id: 'nou', title: 'Funcții noi, pornite de biserică', who: LEAD, lead: 'Funcții care vin oprite. Biserica le pornește când e gata, din Lideri → Cum lucrăm noi → Funcții noi. Până atunci aplicația arată ca înainte.', items: [] },
    ] },

  // ───────────────────────────────────────────────────────────────── 8. Telefonul
  { id: 'telefon', icon: '📱', title: 'Telefonul (Reverb online)', sub: 'linkul personal, programarea, repetițiile, telecomanda',
    lead: 'Fiecare om din echipă intră pe telefon cu linkul lui personal: fără parolă și fără să instaleze ceva. Vede unde slujește, răspunde dacă poate și repetă cântările. Liderii planifică tot de aici.',
    ptour: 'general',
    sections: [
      { id: 'intrare', title: 'Cum intri', lead: 'Nu există cont cu e-mail și parolă. Linkul personal e cheia ta: cine are linkul intră ca tine, deci nu îl da mai departe.',
        steps: [
          'Coordonatorul îți trimite linkul personal, de obicei pe WhatsApp.',
          'Apeși linkul o singură dată. Reverb se deschide și te ține minte.',
          'Data viitoare deschizi direct pagina: rămâi conectat.',
        ],
        items: [
          { t: 'Ai deschis Reverb din iconița de pe ecran?', what: 'Iconița nu știe încă cine ești. Lipești în căsuță linkul primit și apeși „Intră”.', where: 'Prima pagină → căsuța „Lipește aici linkul primit”' },
          { t: 'Reverb ca aplicație pe telefon', what: 'Pune Reverb pe ecranul telefonului, ca o aplicație. Pe Android apeși „Instalează”; pe iPhone urmezi pașii arătați (Partajează → Adaugă pe ecranul principal).', where: 'Planificare → cardul „Reverb ca aplicație pe telefon”', ph: { tab: 'vProg', sel: '#inst' } },
          { t: 'Notificări când ești programat', what: 'Primești o notificare când ești pus într-un serviciu. Pe iPhone merge doar după ce ai pus Reverb pe ecranul principal.', where: 'Planificare → cardul „Notificări când ești programat” → Pornește', ph: { tab: 'vProg', sel: '#bell' } },
          { t: 'Biserica ta', what: 'Dacă slujești în mai multe biserici, aici o alegi pe cea la care lucrezi acum.', where: 'Planificare → sus, lângă numele bisericii', ph: { tab: 'vProg', sel: '#gChurchRow' } },
          { t: 'Ieși', what: 'Te deconectează de pe acest telefon. Ca să intri iar, îți trebuie linkul personal.', where: 'Colțul de sus → Ieși' },
        ] },
      { id: 'planificare', title: 'Planificare (prima filă)', lead: 'Programul și echipa. Sus e ce te privește pe tine; dedesubt, toate serviciile.', items: [
        { t: 'Ești programat', what: 'Serviciile în care ești pus. La fiecare apeși „Pot” sau „Nu pot”, ca liderul să știe din timp. După ce ai confirmat, „Cer să ies” îi cere liderului să te scoată. Eticheta arată cât mai ai până la termen.', where: 'Planificare → cardul „Ești programat”', ph: { tab: 'vProg', sel: '#gMineCard' } },
        { t: 'Zile în care nu pot', what: 'Pui o zi aici și liderii nu te mai pun în ea. ✕ scoate ziua.', where: 'Planificare → „Zile în care nu pot” → Adaugă ziua', ph: { tab: 'vProg', sel: '#gAwayBox' } },
        { t: 'Când pot sluji', what: 'La început de lună spui în ce duminici poți și la ce departament. Apoi „Trimite liderilor”.', where: 'Planificare → cardul „Când pot sluji” → Completează', ph: { tab: 'vProg', sel: '#gOffer' } },
        { t: 'Propune o cântare', what: 'După ce ai spus „Pot”, poți propune o cântare pentru acel serviciu. Liderul vede propunerile și alege.', where: 'Planificare → „Propune o cântare” → Alege', ph: { tab: 'vProg', sel: '#gPropose' } },
        { t: 'Serviciile', what: 'Toate serviciile, în ordine. Apeși unul și se deschide: „Program” arată momentele cu ora lor, pe acte, iar „Echipa” arată cine slujește. O atingere pe o cântare îi deschide versurile cu acorduri sub rând; „Ecran complet” o deschide mare. Cine scrie programul: atinge tonul ca să-l schimbe doar în acest program, trage de mâner ca să mute un moment, îl atinge de două ori ca să-l editeze, „+” ca să adauge sau să dicteze programul. După fiecare schimbare apare „Anulează”. PDF întreabă ce pui în el: General · A4, Simplu, Pentru trupă sau Complet.', where: 'Planificare → lista serviciilor', ph: { tab: 'vProg', sel: '#gList' } },
        { t: 'Filtrele', what: '„Toate”, „Doar unde slujesc” sau, pentru lideri, „Cu locuri libere”.', where: 'Planificare → deasupra listei', ph: { tab: 'vProg', sel: '#gFilt' } },
        { t: 'Prezentarea predicii', what: 'Cine predică își pune singur prezentarea: un fișier sau un link Canva. Ajunge pe calculatorul bisericii, gata de duminică.', where: 'Planificare → „Ești programat” → Pune prezentarea / Link Canva' },
        { t: 'Serviciu nou și cele 8 duminici', who: LEAD, what: '„＋ Serviciu” deschide uneltele: adaugi un serviciu cu dată și titlu sau faci dintr-o apăsare următoarele 8 duminici.', where: 'Planificare → ＋ Serviciu', ph: { tab: 'vProg', sel: '#gNew' } },
        { t: 'Programează echipa', who: LEAD, what: 'Completează singur echipele pentru săptămânile următoare, ținând cont de zilele în care oamenii nu pot. Tu verifici și corectezi.', where: 'Planificare → ＋ Serviciu → Programează echipa' },
        { t: 'Spune ce să fac', who: LEAD, what: 'Asistentul: scrii sau spui ce vrei („pune trei cântări de laudă duminică”). Îți arată propunerea și o salvează doar după ce apeși „Salvează”.', where: 'Planificare → ＋ Serviciu → Spune ce să fac' },
        { t: 'Editezi un serviciu', who: LEAD, what: 'În serviciul deschis: „Completează echipa” umple locurile libere, „Editează” îți lasă să alegi omul fiecărui post, să adaugi posturi și să schimbi momentele. „Amintește-i” trimite un mesaj celui care n-a răspuns.', where: 'Planificare → un serviciu → bara de jos a cartonașului' },
        { t: 'Oameni pe duminici', who: LEAD, what: 'Un tabel cu oamenii pe verticală și duminicile pe orizontală: vezi dintr-o privire cine slujește prea des și cine deloc.', where: 'Planificare → Servicii | Oameni pe duminici', ph: { tab: 'vProg', sel: '#gView' } },
        { t: 'Cereri și locuri libere', who: LEAD, what: 'Cine cere să fie scos (Aprob / Refuz), cine n-are nicio duminică liberă și ce locuri sunt libere în curând.', where: 'Planificare → cardul liderului, sus', ph: { tab: 'vProg', sel: '#gLead' } },
      ] },
      { id: 'proiectie', title: 'Proiecție (a doua filă)', lead: 'Telefonul ca telecomandă. Merge doar pe Wi-Fi-ul bisericii și doar după ce calculatorul bisericii a fost legat de Reverb online.', items: [
        { t: 'Mută slide-urile', what: 'Treci la slide-ul următor sau alegi alt moment, de pe telefon. Pentru cine conduce închinarea sau pentru operator, din sală.', where: 'Proiecție → Mută slide-urile', ph: { tab: 'vProj', sel: '#goLive' } },
        { t: 'Vezi slide-urile', what: 'Vezi pe telefon ce e acum pe ecran, fără să poți schimba ceva.', where: 'Proiecție → Vezi slide-urile', ph: { tab: 'vProj', sel: '#goSee' } },
        { t: 'Acorduri live', what: 'Versurile cu acorduri ale cântării de pe ecran, care se schimbă odată cu slide-urile. Pentru instrumentiști.', where: 'Proiecție → Acorduri live', ph: { tab: 'vProj', sel: '#goChords' } },
      ] },
      { id: 'muzica', title: 'Muzică (a treia filă)', lead: 'Trei părți, alese sus: Repetiții (ce ai de învățat), Bibliotecă (toate cântările) și Studio (pregătirea trupei).', items: [
        { t: 'Repetițiile mele', what: 'Cântările serviciilor în care slujești, pe următoarele 45 de zile. 🎧 înseamnă că are track-uri de ascultat.', where: 'Muzică → Repetiții', ph: { tab: 'vMd', sel: '#myRep' } },
        { t: 'Cântarea cu acorduri', what: 'Sus schimbi tonul (acordurile se transpun), arăți sau ascunzi acordurile și mărești literele. Din ⋯: „Toată piesa pe ecran”, PDF, iar cine are voie: „Corectează” și „Trimite echipei”.', where: 'Apeși pe orice cântare' },
        { t: 'Playerul de repetiție', what: 'La cântările cu track-uri: mixer cu un fader pe grupă (mut și solo), tempo mai încet sau mai repede, tonul, „Repetă” și bucla A–B. Secțiunile devin butoane: apeși ca să sari la refren, ții apăsat ca să-l repeți.', where: 'Cântarea deschisă → playerul de jos → Mixer' },
        { t: 'Biblioteca', what: 'Toate cântările bisericii, cu căutare după titlu sau vers. „Cântare nouă” adaugă una; cine are voie o poate corecta.', where: 'Muzică → Bibliotecă', ph: { tab: 'vMd', sel: '#sFind' } },
        { t: 'Studio: pregătește trupa', what: 'Alegi serviciul și, la fiecare cântare, tonul și structura (ce secțiuni, în ce ordine). „Deschide MD & Track” duce la calculatorul bisericii (pe Wi-Fi-ul ei).', where: 'Muzică → Studio', ph: { tab: 'vMd', sel: '#goMd' } },
        { t: 'Cântare trimisă echipei', what: 'Când liderul trimite o cântare echipei, ea apare sus 24 de ore, cu „Deschide cu acorduri”, iar fila Muzică are un punct.', where: 'Muzică → banda de sus' },
      ] },
      { id: 'azi', title: 'Azi', who: LEAD, lead: 'Pagina liderului: ce are de rezolvat săptămâna asta, fără să caute prin programe.', items: [] },
      { id: 'oameni', title: 'Oameni', who: COORD, lead: 'De aici intră oamenii în Reverb. Fiecare om are linkul lui, rolul lui și departamentele lui.', items: [
        { t: 'Link nou pentru un om', what: 'Scrii numele, alegi rolul (Membru, Lider sau Coordonator) și departamentele, apoi „Link nou”. Îl trimiți cu „WhatsApp” sau „Copiază”.', where: 'Oameni → rândul de sus → Link nou', ph: { tab: 'vPeople', sel: '#nGo' } },
        { t: 'Rolurile', what: 'Membru: își vede programarea și cântările. Lider: planifică serviciile. Coordonator: dă linkuri, leagă calculatorul bisericii și vede tot. „Doar vede” lasă un om să vadă programul fără Proiecție și Muzică.', where: 'Oameni → rândul omului', ph: { tab: 'vPeople', sel: '#people' } },
        { t: 'Telefon pierdut', what: '„Link nou” pe rândul omului face un link nou; cel vechi nu mai merge. „Scoate” îl scoate din biserică.', where: 'Oameni → rândul omului → Link nou / Scoate' },
        { t: 'Codul pentru versuri', what: 'Un cod pe care membrii îl scriu înainte să corecteze o cântare, ca biblioteca să nu fie schimbată din greșeală.', where: 'Oameni → „Codul pentru versuri”' },
      ] },
      { id: 'salvare', title: 'Salvarea și lipsa internetului', lead: 'Nu există buton de salvare. Sus vezi mereu starea: „Se trimite…”, „Salvat ✓” sau câte schimbări așteaptă internetul.', items: [] },
      { id: 'sala', title: 'În biserică, pe Wi-Fi', lead: 'Paginile pe care le dă calculatorul bisericii, nu internetul: telecomanda, desfășurătorul scenei, luminile. Le deschizi cu un cod QR sau cu linkul fix.', items: [] },
    ] },

  // ───────────────────────────────────────────────────────────────── 9. Setări
  { id: 'setari', icon: '⚙', title: 'Setări și legături', sub: 'Reverb online, asistentul, actualizările',
    lead: 'Lucrurile care se fac o dată: numele bisericii, legătura cu telefoanele, serviciile din afară (Planning Center, Canva), asistentul.',
    sections: [
      { id: 'legaturi', title: 'Legăturile', lead: 'Setările sunt pe grupe. Cea mai importantă pentru o echipă e Reverb online: ea leagă Planificarea de pe calculator cu telefoanele oamenilor.', items: [] },
      { id: 'toate', title: 'Tot ce e în Setări', lead: 'Setările le face liderul echipei. Sunt pe cinci grupe; mai jos e fiecare intrare și la ce ajută.', items: [
        { t: 'Biserica', what: 'Numele, codul, logoul și viziunea echipei.', where: '⚙ Setări → Biserica și aspectul → Biserica', show: { p: 'set:church' } },
        { t: 'Aspect și funcții', what: 'Culoarea bisericii și ce module folosiți (Lumini, MD & Track, Lideri…). Modulele nefolosite se ascund, ca aplicația să rămână simplă.', where: '⚙ Setări → Biserica și aspectul → Aspect și funcții', show: { p: 'set:brand' } },
        { t: 'Unde stau modulele', what: 'Butoanele zonelor: sus, în bară, sau pe o coloană în stânga.', where: '⚙ Setări → Biserica și aspectul → Unde stau modulele', show: { p: 'set:rail' } },
        { t: 'Mod rapid', what: 'Mai puține efecte și animații, pentru calculatoare mai slabe.', where: '⚙ Setări → Biserica și aspectul → Mod rapid', show: { p: 'set:lite' } },
        { t: 'Rutare audio', what: 'Ce iese pe fiecare ieșire a plăcii de sunet: track-urile în sală, click-ul și ghidul în căști, pad-ul, microfonul MD-ului.', where: '⚙ Setări → Sunet → Rutare audio', show: { p: 'set:audio' } },
        { t: 'Planning Center', what: 'Leagă contul Planning Center al bisericii, ca să iei de acolo cântările și programele.', where: '⚙ Setări → Conectări → Planning Center', show: { p: 'set:pco' } },
        { t: 'Canva', what: 'Design-urile bisericii din Canva, direct în program: fiecare pagină devine un slide.', where: '⚙ Setări → Conectări → Canva', show: { p: 'set:canva' } },
        { t: 'Control din rețea', what: 'Pentru Companion sau Stream Deck: Reverb răspunde la aceleași comenzi ca un ProPresenter. Vine oprit.', where: '⚙ Setări → Conectări → Control din rețea', show: { p: 'set:proapi' } },
        { t: 'Mai multe calculatoare', what: 'Un calculator pentru versuri și altul pentru track-uri, în aceeași rețea: lucrează pe același program.', where: '⚙ Setări → Calculatoare și acces → Mai multe calculatoare', show: { p: 'set:pcs' } },
        { t: 'Fără PIN', what: 'Oricine e pe Wi-Fi-ul bisericii intră fără PIN. Comod într-o rețea doar a echipei; nu o porni pe o rețea deschisă tuturor.', where: '⚙ Setări → Calculatoare și acces → Fără PIN', show: { p: 'set:nopin' } },
        { t: 'Acces de acasă și backup', what: 'Voluntarii își văd programarea de acasă, liderii ajung la Planificare, iar o copie zilnică a datelor se face pe un disc din rețea.', where: '⚙ Setări → Calculatoare și acces → Acces de acasă și backup', show: { p: 'set:sec' } },
        { t: 'Dă aplicația altor biserici', what: 'Salvezi cântările într-un fișier pentru altă biserică sau faci un link personal pentru un lider din zonă.', where: '⚙ Setări → Calculatoare și acces → Dă aplicația altor biserici', show: { p: 'set:share' } },
        { t: 'Propuneri', what: 'Scrii ce ai vrea să fie altfel în aplicație. Ajunge la cei care o fac.', where: 'Ajutor → Propuneri și păreri pentru aplicație' },
      ] },
      { id: 'actualizari', title: 'Actualizările', lead: 'Reverb își caută singur actualizările pe internet și le instalează doar dacă sunt semnate, la următoarea pornire. Duminica nu depinde de internet.', items: [
        { t: 'Caută actualizări acum', what: 'Dacă vrei versiunea nouă pe loc: meniul bisericii → Caută actualizări. Tot acolo vezi versiunea de acum.', where: 'Bara de sus → numele bisericii → Caută actualizări', show: { g: '#churchBtn' } },
      ] },
    ] },
];

/** Cartea gata de arătat: rândurile hărții (manual.js) intră în secțiunea lor, după ce e scris de mână.
 *  where: 'computer' (Arată-mi = deschide locul), 'phone' (Arată-mi = luminează pe telefon), 'web' (doar de citit). */
export function bookWith(manual = [], where = 'computer') {
  const byZ = new Map();
  for (const m of manual) { if (!m.z) continue; if (!byZ.has(m.z)) byZ.set(m.z, []); byZ.get(m.z).push(m); }
  const book = BOOK.map(c => ({ ...c, tour: where === 'computer' ? c.tour : where === 'phone' ? c.ptour : undefined,
    sections: c.sections.map(s => {
      const own = (s.items || []).map(it => ({ ...it, show: where === 'computer' ? it.show : where === 'phone' ? it.ph : undefined }));
      const fromMap = (byZ.get(c.id + '.' + s.id) || []).map(m => ({ t: m.t, what: m.h, where: m.w, k: m.k, show: where === 'computer' && (m.p || m.g) ? { p: m.p, g: m.g } : undefined }));
      return { ...s, items: [...own, ...fromMap] };
    }) }));
  if (where !== 'phone') return book;
  const first = ['incepe', 'telefon'];                      // pe telefon, capitolul telefonului vine al doilea
  return [...first.map(id => book.find(c => c.id === id)), ...book.filter(c => !first.includes(c.id))];
}

/** toate secțiunile cărții, ca 'capitol.secțiune' (testul verifică fiecare z din manual.js cu lista asta) */
export const bookSections = () => BOOK.flatMap(c => c.sections.map(s => c.id + '.' + s.id));
