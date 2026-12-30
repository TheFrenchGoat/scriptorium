// src/renderer/components/editor/WbFolderDialog.tsx
// Fenetre des dossiers de fiches : creer, renommer, ranger une fiche.
import React, { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { wbFolderPath } from "../../../shared/wb-folders";
import { Icon } from "../common/Icon";
import { Modal } from "../common/Modal";
import type { EditorController } from "./useEditorController";

export type WbFolderRequest =
  | { mode: "new"; parentId: string | null; itemId?: string }
  | { mode: "rename"; folderId: string; name: string }
  | { mode: "move"; itemId: string };

interface WbFolderDialogProps {
  controller: EditorController;
  request: WbFolderRequest | null;
  onChange: (request: WbFolderRequest | null) => void;
}

export function WbFolderDialog({ controller, request, onChange }: WbFolderDialogProps): React.ReactElement {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [failed, setFailed] = useState(false);
  const data = controller.data();
  const folders = data.wbFolders ?? [];
  const item = request?.mode === "move" ? data.world?.[request.itemId] : undefined;

  useEffect(() => {
    setName(request?.mode === "rename" ? request.name : "");
    setFailed(false);
  }, [request]);

  const close = (): void => onChange(null);

  const confirm = (): void => {
    if (!request || request.mode === "move" || !name.trim()) return;
    let done = false;
    if (request.mode === "rename") {
      done = name.trim() === request.name || controller.renameWbFolder(request.folderId, name);
    } else {
      // Creer puis ranger la fiche : une seule etape a annuler.
      controller.wbBatch("wbHistFolderCreate", () => {
        const id = controller.addWbFolder(name, request.parentId);
 done = id !== null;
 if (id && request.itemId) controller.setWbItemFolder(request.itemId, id);
      });
    }
    if (done) close();
    else setFailed(true);
  };

  const move = (folderId: string | null): void => {
    if (request?.mode === "move") controller.setWbItemFolder(request.itemId, folderId);
    close();
  };

  const choices = folders
    .map((folder) => ({ id: folder.id, path: wbFolderPath(folders, folder.id).map((entry) => entry.name).join(" / ") }))
    .sort((a, b) => a.path.localeCompare(b.path, undefined, { sensitivity: "base", numeric: true }));

  const title = !request ? "" : t(request.mode === "new" ? "wbFolderNew" : request.mode === "rename" ? "wbFolderRename" : "wbFolderMove");

  return (
    <Modal
      open={request !== null}
      title={title}
      onCancel={close}
      onPrimary={confirm}
      footer={
 <>
   <button type="button" onClick={close}>{t("cancel")}</button>
          {request && request.mode !== "move" && (
            <button type="button" id="wbFolderConfirm" className="btn-primary" disabled={!name.trim()} onClick={confirm}>
       {t(request.mode === "new" ? "create" : "rename")}
     </button>
   )}
 </>
      }
    >
      {request && request.mode !== "move" && (
        <div className="wb-folder-form">
   <input
            type="text"
     id="wbFolderNameInput"
     autoFocus
     maxLength={80}
     placeholder={t("wbFolderName")}
     aria-label={t("wbFolderName")}
     value={name}
     onChange={(event) => { setName(event.target.value); setFailed(false); }}
   />
   {failed && <div className="wb-sheet-rel-error" role="alert">{t("wbFolderExists")}</div>}
        </div>
      )}
      {request?.mode === "move" && item && (
        <div className="wb-folder-form">
   <button type="button" className="wb-folder-choice" aria-pressed={!item.folderId} onClick={() => move(null)}>{t("wbFolderNone")}</button>
   {choices.map((choice) => (
     <button type="button" key={choice.id} className="wb-folder-choice" aria-pressed={item.folderId === choice.id} onClick={() => move(choice.id)}>
       <Icon name="wbFolder" size={14} /> {choice.path}
     </button>
   ))}
          <button type="button" className="wb-folder-choice wb-folder-choice-new" onClick={() => onChange({ mode: "new", parentId: null, itemId: request.itemId })}>
     <Icon name="plus" size={14} /> {t("wbFolderNew")}
          </button>
        </div>
      )}
    </Modal>
  );
}
