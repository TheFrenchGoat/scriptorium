// src/renderer/lib/wb-panel.ts
// Demandes d affichage d une fiche dans le volet de gauche. N importe quel
// composant peut appeler openWbPanel(id) (nom surligne, champ reference...) ;
// la barre laterale ecoute avec useWbPanelListener.
import { useEffect, useRef } from "react";

export const WB_PANEL_EVENT = "scriptorium:wb-panel";

export type WbPanelAction = "open" | "close" | "toggle";

export interface WbPanelEventDetail {
  action: WbPanelAction;
  itemId?: string | null;
}

export function dispatchWbPanelEvent(detail: WbPanelEventDetail): void {
  window.dispatchEvent(new CustomEvent<WbPanelEventDetail>(WB_PANEL_EVENT, { detail }));
}

export function openWbPanel(itemId?: string | null): void {
  dispatchWbPanelEvent({ action: "open", itemId });
}

export function closeWbPanel(): void {
  dispatchWbPanelEvent({ action: "close" });
}

export function toggleWbPanel(): void {
  dispatchWbPanelEvent({ action: "toggle" });
}

/** La fonction recue peut changer a chaque affichage : la derniere est appelee. */
export function useWbPanelListener(handler: (detail: WbPanelEventDetail) => void): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const listener = (event: Event): void => {
      const detail = (event as CustomEvent<WbPanelEventDetail>).detail;
      if (detail) handlerRef.current(detail);
    };
    window.addEventListener(WB_PANEL_EVENT, listener);
    return () => window.removeEventListener(WB_PANEL_EVENT, listener);
  }, []);
}
