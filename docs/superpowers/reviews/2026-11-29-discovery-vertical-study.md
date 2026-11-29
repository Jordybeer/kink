# M1 · zelfstandige ontdekkingsproef

## Scope
Nieuwe route: `/hotter/journey/self/discovery`, vanuit de studio bereikbaar. De bestaande Botanical-conversation blijft intact. Geen productiedata, profielopslag, globale tokens of dependencies veranderd.

## Beslissingen
- De drie inhoudelijk ontworpen draden (machtsdynamiek, manchetten, nazorg) gebruiken de centrale vijf statuslabels en hints. Ontdekken is het aanvangstempo; Snel invullen slaat verdieping over. Iedere verdieping is direct over te slaan; harde grens gaat direct naar een ander onderwerp. Verdieping verandert nooit de status. De specifieke rolkeuze leidt tot een passende vervolgcontext; bij onzekerheid is een open antwoord voldoende. Eigen woorden worden alleen op verzoek geopend. Geen afgeleide voorkeur, compatibiliteit of toestemming.
- Eén doorlopend warm papier/donkergroen oppervlak, geen kaarten of illustraties. Betekenisvolle fragmenten worden alleen binnen vervolgvragen onderstreept. Een korte handoff geeft drukfeedback; onderbreking annuleert de voortgang maar behoudt de expliciete keuze. Contextfuncties staan in een disclosure. De vorige route blijft referentie.
- Teruggaan filtert verouderde diepte uit de geschiedenis. Wijzigingen naar harde grens laten oude diepte niet opnieuw verschijnen. Concepttekst blijft in geheugen tijdens schermbezoek maar wordt verborgen bij achtergronding. Er is geen duurzame opslag en verlaten/herladen wist de proef. Geen echte data invoeren.

## Verificatie
- 2273 model- en kleurassertions uitgevoerd vóór commit, met dezelfde geëxporteerde beslisfuncties; 221 eindpaden doorlopen, alle statussen, alle antwoordopties en overslaan, snelle modus, terugkeer na grenswijziging en ongeldige events.
- Berekend minimum contrast gewone tekst (canvas en geselecteerde achtergrond): Daylight 4.94:1, Dusk 5.53:1. Markeringen: 4.68:1 / 4.81:1. Dit is een controle van de lokale kleurwaarden, geen gemeten rendercontrast.
- Vitest en Playwright-regressies toegevoegd. Deze testbestanden zijn in deze sessie niet uitgevoerd in de volledige repository. De eerdere preview-build op 0fd2436 was READY na correctie van de icon audit. De build op c4fafd1 was eveneens READY. Laatste correctie: voorkom een dubbele tik op dezelfde keuze na een handoff, maar blokkeer niet alle verschillende keuzes binnen het korte tijdsvenster. De definitieve build wordt apart gecontroleerd.
- Geen onafhankelijke subagent-, Jam-, fysieke iPhone- of browserrepetitie beschikbaar in deze sessie. De visuele en interactieacceptatie blijft daarom open, ondanks de werkende experimentele code. Geen productiepromotie.
