import { memo, useCallback } from "react";
import { Modal, Box } from "@mui/material";

import { StyledButton } from "@/app/styles/shared/buttons";
import {
  StyledDialog,
  StyledDialogText,
  StyledDialogTitle,
} from "@/app/styles/shared/dialogs";

type ConfirmActionModalProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor: "success" | "error";
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
};

function ConfirmActionModal({
  open,
  title,
  message,
  confirmLabel,
  confirmColor,
  onClose,
  onConfirm,
}: ConfirmActionModalProps) {
  const handleConfirm = useCallback(async () => {
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error(error);
    }
  }, [onConfirm, onClose]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="confirm-action-modal-title"
      aria-describedby="confirm-action-modal-description"
    >
      <StyledDialog>
        <StyledDialogTitle
          id="confirm-action-modal-title"
          variant="h6"
          component="h2"
        >
          {title}
        </StyledDialogTitle>

        <StyledDialogText id="confirm-action-modal-description">
          {message}
        </StyledDialogText>

        <Box sx={{ mt: 5, display: "flex", justifyContent: "space-between" }}>
          <StyledButton variant="outlined" onClick={onClose}>
            Cancel
          </StyledButton>
          <StyledButton
            variant="contained"
            color={confirmColor}
            onClick={handleConfirm}
            sx={{ color: "#fff" }}
          >
            {confirmLabel}
          </StyledButton>
        </Box>
      </StyledDialog>
    </Modal>
  );
}

export default memo(ConfirmActionModal);
