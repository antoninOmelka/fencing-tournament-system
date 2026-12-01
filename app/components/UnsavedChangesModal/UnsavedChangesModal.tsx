import { memo } from "react";
import { Modal, Box } from "@mui/material";

import { StyledButton } from "@/app/styles/shared/buttons";
import {
  StyledDialog,
  StyledDialogText,
  StyledDialogTitle,
} from "@/app/styles/shared/dialogs";

type UnsavedChangesModalProps = {
  open: boolean;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
};

function UnsavedChangesModal({
  open,
  message,
  onClose,
  onConfirm,
}: UnsavedChangesModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="unsaved-changes-modal-title"
      aria-describedby="unsaved-changes-modal-description"
    >
      <StyledDialog>
        <StyledDialogTitle
          id="unsaved-changes-modal-title"
          variant="h6"
          component="h2"
        >
          Unsaved changes
        </StyledDialogTitle>

        <StyledDialogText id="unsaved-changes-modal-description">
          {message}
        </StyledDialogText>

        <Box
          sx={{
            mt: 5,
            display: "flex",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <StyledButton variant="outlined" onClick={onClose}>
            Stay
          </StyledButton>
          <StyledButton variant="contained" color="error" onClick={onConfirm}>
            Leave without saving
          </StyledButton>
        </Box>
      </StyledDialog>
    </Modal>
  );
}

export default memo(UnsavedChangesModal);
