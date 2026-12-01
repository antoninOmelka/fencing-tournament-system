import { memo, useCallback } from "react";
import { Modal, Box } from "@mui/material";

import { StyledButton } from "@/app/styles/shared/buttons";
import {
  StyledDialog,
  StyledDialogText,
  StyledDialogTitle,
} from "@/app/styles/shared/dialogs";

type MissingFieldsModalProps = {
  open: boolean;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
};

function MissingFieldsModal({
  open,
  message,
  onClose,
  onConfirm,
}: MissingFieldsModalProps) {
  const handleConfirm = useCallback(() => {
    onConfirm();
    onClose();
  }, [onConfirm, onClose]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="missing-fields-modal-title"
      aria-describedby="missing-fields-modal-description"
    >
      <StyledDialog>
        <StyledDialogTitle
          id="missing-fields-modal-title"
          variant="h6"
          component="h2"
        >
          Missing participant details
        </StyledDialogTitle>

        <StyledDialogText id="missing-fields-modal-description">
          {message}
        </StyledDialogText>

        <Box sx={{ mt: 5, display: "flex", justifyContent: "space-between" }}>
          <StyledButton variant="outlined" onClick={onClose}>
            No
          </StyledButton>
          <StyledButton variant="contained" onClick={handleConfirm}>
            Yes
          </StyledButton>
        </Box>
      </StyledDialog>
    </Modal>
  );
}

export default memo(MissingFieldsModal);
