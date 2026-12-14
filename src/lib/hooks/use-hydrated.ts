import { useSyncExternalStore } from "react";

// Hook que indica se o componente já foi hidratado no navegador.

// Não há nada para assinar: o valor só muda entre servidor/hidratação e cliente.
const subscribe = () => () => {};

// false no servidor e na hidratação, true depois no navegador
// (útil para evitar divergência de HTML em conteúdo que só existe no cliente)
export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );