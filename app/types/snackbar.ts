export type SnackbarSeverity = "success" | "warning" | "error";

export type SnackbarContextValue = {
  showSnackbar: (message: string, severity: SnackbarSeverity) => void;
};
