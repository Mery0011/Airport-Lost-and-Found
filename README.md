# Airport Lost & Found
Unzip the project and open index.html in a browser. Search in English. Staff can add a record from the form below the results. Records added in one browser are local to that browser and origin.

## Demo
Try “I lost my earbud case near Gate 12. It has a flower on it.” LF-101 should appear first. Try “a violin” for an empty result. Add a found umbrella with a sunflower pattern and search for it.

## Retrieval and generation
search.js recognizes common item aliases and ranks records using matching details and location. This small offline demo uses explicit English synonyms, without embeddings. It displays up to three candidates with the source descriptions and a template explanation. It does not verify ownership.

For local RAG with generated explanations, start Ollama with a text model installed, then run python3 server.py --model MODEL_NAME and open http://127.0.0.1:8765. The local server sends only the query and retrieved records to Ollama. If Ollama is unavailable, source cards remain visible. The 60 fictional records represent one airport.

## Shared Atlas inventory
Install dependencies with `python3 -m pip install -r requirements.txt` in a virtual environment.
Set MONGODB_URI in the server environment to an Atlas database-user connection string
with read/write access to airport_lost_found. Allow the server IP in Atlas.
Set LOST_FOUND_STAFF_KEY to a long random secret shared only with staff.
Start `python3 server.py` and open http://127.0.0.1:8765.
Use HTTPS when hosting for other devices. Opening index.html directly runs the offline demo.
The shared API reads and writes airport_lost_found.found_items. The 60 demo items remain local fixtures.
Old browser records remain on their original browser and origin. Online passenger reports with contact details are stored in airport_lost_found.lost_reports. The public search reads only found_items.
