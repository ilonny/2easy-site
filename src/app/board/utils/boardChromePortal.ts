/**
 * Board tool flyouts/tooltips must portal into the board chrome layer — not
 * document.body. Lesson boards open inside a HeroUI/React Aria Modal; anything
 * portaled outside the dialog is marked inert and cannot receive clicks
 * (search inputs look fine but never focus).
 */
export const BOARD_FLYOUT_HOST_ATTR = "data-board-flyout-host";

export const getBoardFlyoutHost = (): HTMLElement => {
  if (typeof document === "undefined") {
    throw new Error("getBoardFlyoutHost requires document");
  }
  const host = document.querySelector<HTMLElement>(`[${BOARD_FLYOUT_HOST_ATTR}]`);
  return host || document.body;
};
