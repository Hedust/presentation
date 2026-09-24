# Local slide media

Put your images and videos in this folder. Subfolders are supported.

In the editor, select an Image or Video slide, click **Choose local file**, then choose a file from **Files in media**. Click **Refresh files** after adding files while the list is open.

Images: PNG, JPG/JPEG, WebP, GIF, AVIF, SVG, BMP.
Videos: MP4, WebM, OGV, MOV. Playback depends on the browser's codec support; MP4 with H.264 video is a practical default.

Files remain on this computer during local editing. Slides store a `/media/…` URL, not a temporary browser URL. Keep the file at the same location for reloads and JSON imports to work. JSON export does not embed media; copy this folder alongside the deck when moving to another computer.

`npm run build` copies supported files and a catalog into `dist/media` for deployment. Every supported file in this folder will be included, even if no slide currently uses it. Personal media files are ignored by Git.
