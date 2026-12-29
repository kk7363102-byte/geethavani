# GEETHAVANI

A multi-language illustrated storybook reader web app (PWA) featuring stories across 9 languages, parallel English translation, voice narration, reading progress tracking, and offline support.

Every storybook concludes with the dedication plaque: **Designed and Developed by Koushik Shetty**.

## Included Languages (24 Storybooks)

| Language | Script | Storybooks |
| --- | --- | --- |
| English | English | *The Lantern Maker's Song*, *The Boy Who Grew a Violin*, *Letters Between the Pages* (Love Story), *The Last Train from Maplewood* (Love Story), *Tides of Autumn* (Love Story) |
| Kannada | ಕನ್ನಡ | *ನಕ್ಷತ್ರಗಳ ದಾರಿ*, *ಮಳೆಬಿಲ್ಲು ಮತ್ತು ಕಾಗದದ ಹಡಗು*, *ಮಳೆಯಲ್ಲಿ ಅರಳಿದ ಪ್ರೀತಿ* (Love Story), *ಕಾಫಿ ಕಪ್ಪಿನ ಕವಿತೆ* (Love Story), *ಬೆಳದಿಂಗಳ ದಡದಲ್ಲಿ* (Love Story) |
| Hindi | हिन्दी | *चाँद और नन्ही नाव* (*The Moon and the Little Boat*), *बोलने वाला नीम का पेड़* (*The Whispering Neem Tree*) |
| Telugu | తెలుగు | *వేణువు రహస్యం* (*The Secret of the Flute*), *నక్షత్రాల తోట* (*The Garden of Stars*) |
| Tamil | தமிழ் | *மழைத் துளியின் பயணம்* (*Journey of a Raindrop*), *காலையின் முதல் பறவை* (*The First Bird of Morning*) |
| Malayalam | മലയാളം | *കടൽക്കരയിലെ വിളക്ക്* (*The Lamp by the Sea*), *പൂമ്പാറ്റയുടെ സ്വപ്നം* (*The Butterfly's Dream*) |
| Tulu | ತುಳು | *ಕಡಲ ತೀರದ ಸಿರಿಗತೆ* (*The Golden Shell of the Shore*), *ಮಲ್ಲಿಗೆದ ಮದಿಮೆ* (*The Jasmine's Gift*) |
| Spanish | Español | *El Jardín de las Palabras* (*The Garden of Words*), *La Carta en el Viento* (*The Letter in the Wind*) |
| French | Français | *L'Horloge des Nuages* (*The Clock of Clouds*), *Le Boulanger des Étoiles* (*The Baker of Stars*) |

## Features

- **Bilingual Reading Mode:** Toggle inline English translations beneath each paragraph (`B` key or **Translate** button).
- **Read Aloud Narration:** Built-in Web Speech API narration matched to each story's language.
- **Reader Themes & Typography:** Day Paper, Warm Sepia, and Midnight Indigo themes with adjustable font size (`A-` / `A+`).
- **Offline-Ready PWA:** Service worker caches the app shell, stories, and covers (`manifest.json` + `sw.js`).
- **Favorites, Bookmarks & Resume Reading:** Saved privately in browser `localStorage`.
- **Add Your Own Story:** Write or paste multi-page stories in any language right inside the app.
- **Dedicated End Page:** Every storybook ends with its localized closing word, reflection moral, and attribution card.

## Running Locally

- **Quick Preview:** Open `index.html` directly in any browser.
- **Full App / Offline Mode (Windows):** Double-click `Launch-GEETHAVANI.vbs` to launch GEETHAVANI in a standalone app window, or serve the folder over HTTP:
  ```bash
  python -m http.server 8765
  ```
- **Optional Desktop Shortcut (Windows):** Run `Create-Desktop-Shortcut.ps1` in PowerShell.

## Creator

**Designed and Developed by Koushik Shetty**
