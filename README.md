# Unicare Patient Management System

## Run the web page locally

Python 3 is enough to preview the current static web pages; Maven and a database are not needed for this preview.

From the project root, run this in PowerShell:

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory src\main\webapp
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser. Stop the local server with `Ctrl+C`.

This serves the HTML files only. Java servlet and database features are not connected to this preview.