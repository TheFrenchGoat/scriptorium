// Un fichier lache sur la fenetre ne doit pas remplacer le logiciel.
function blockFileDrop(event: DragEvent): void {
  if (event.dataTransfer && Array.from(event.dataTransfer.types).includes("Files")) {
    event.preventDefault();
  }
}

window.addEventListener("dragover", blockFileDrop);
window.addEventListener("drop", blockFileDrop);

export {};
