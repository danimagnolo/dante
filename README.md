# Dante

App di ripasso sull’Inferno per classi di maturità professionale. Si apre dal link di GitHub Pages e si può installare su iPhone, Android, Windows e Mac.

## Correggere un testo

1. Apri la cartella `dati` e poi il file del canto, per esempio `c05.json` per il canto V.
2. Clicca sulla matita in alto a destra.
3. Cerca la frase con Ctrl+F e cambia solo le parole fra le virgolette. Virgolette dritte, virgole a fine riga e parentesi devono restare dove sono. Dentro il testo usa le virgolette «» o “”.
4. Clicca su «Commit changes».

Dopo qualche minuto la modifica è in rete. Le app già installate la scaricano da sole e avvisano con il messaggio «Ci sono contenuti aggiornati». Se un file viene salvato con un errore, le app installate tengono la versione precedente. Chi apre il link per la prima volta vede invece l’errore, quindi conviene ricontrollare la pagina dopo ogni modifica.

## Che cosa c’è nei file

| File | Contenuto |
| --- | --- |
| `dati/c01.json` … `dati/c34.json` | un canto per file |
| `dati/gen.json` | le cinque sezioni su Dante (vita, opere, prima di lui), la Commedia e la struttura dell’Inferno |
| `dati/def.json` | le definizioni delle figure retoriche |
| `dati/fig.json` | la raccolta degli esempi per ogni figura |
| `dati/indice.json` | titoli dei canti, conteggi della pagina iniziale, pagina dei peccati (`pec`) e dei custodi (`cus`) |
| `img` | incisioni di Gustave Doré, più tre disegni (`s16`, `s20`, `s27`) |

Dentro il file di un canto

| Sigla | Contenuto |
| --- | --- |
| `t` | titolo |
| `br`, `pt` | riassunto e punti del livello base |
| `parti` | lettura guidata, con il commento (`c`) e le note (`an`) |
| `ter` | parafrasi, una voce per terzina |
| `pers` | schede dei personaggi, con chi sono (`chi`), origine (`ori`), scelta di Dante (`dan`), approfondimento (`av`) e fonti (`fo`) |
| `qa` | domande già risolte della sezione «Chiedi», con risposta base (`b`) e più ampia (`m`) |
| `gd` | domanda principale con risposta base (`b`), media (`m`) e avanzata (`a`) |
| `dom` | altre domande aperte (`q`) con risposta (`r`) |
| `fig` | figure retoriche, con i versi e la spiegazione dell’effetto |
| `es` | esercizi. `q` è la domanda, `o` le opzioni, `a` la risposta giusta contando da zero, `s` la spiegazione, `l` il livello |
| `lk` | link alle letture di Gassman (`g`) e di Benigni (`b`) |
