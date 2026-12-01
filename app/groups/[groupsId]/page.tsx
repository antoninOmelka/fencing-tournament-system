"use client";

import "@/app/styles/global/global.css";

import { useEffect, useRef, useState } from "react";
import EditableGroupTable from "@/app/components/EditableGroupTable/EditableGroupTable";
import Loading from "@/app/components/Loading/Loading";
import UnsavedChangesModal from "@/app/components/UnsavedChangesModal/UnsavedChangesModal";
import { StyledButton } from "@/app/styles/shared/buttons";
import { useParams, useRouter } from "next/navigation";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Link from "next/link";
import { CircularProgress } from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import { useGroup } from "@/app/hooks/useGroup";

function EditableGroupTableView() {
  const params = useParams();
  const router = useRouter();
  const groupId = params?.groupsId ? Number(params.groupsId) : null;
  const { group, setGroup, isLoading, isSaving, isDirty, saveGroup } =
    useGroup(groupId);
  const [isValid, setIsValid] = useState<boolean>(true);
  const [leaveModalOpen, setLeaveModalOpen] = useState<boolean>(false);
  const pendingLeave = useRef<string | null>(null);
  const allowLeave = useRef(false);
  const hasUnsavedWork = isDirty || !isValid;

  // Closing the tab, following a link, or pressing Back leaves the editor
  // without saving. Stop that and ask first.
  useEffect(() => {
    if (!hasUnsavedWork) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowLeave.current) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    };

    const handleClick = (event: MouseEvent) => {
      if (allowLeave.current) {
        return;
      }
      const href = leaveHref(event);
      if (href === null) {
        return;
      }
      event.preventDefault();
      pendingLeave.current = href;
      setLeaveModalOpen(true);
    };

    const handlePopState = () => {
      if (allowLeave.current) {
        return;
      }
      pushLeaveGuard();
      pendingLeave.current = "back";
      setLeaveModalOpen(true);
    };

    pushLeaveGuard();
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [hasUnsavedWork]);

  // Saving removes the extra history entry that was holding the Back button.
  useEffect(() => {
    if (hasUnsavedWork || !window.history.state?.duelboardLeaveGuard) {
      return;
    }
    window.history.back();
  }, [hasUnsavedWork]);

  function confirmLeave() {
    const target = pendingLeave.current ?? "/groups";
    allowLeave.current = true;
    setLeaveModalOpen(false);
    if (target === "back") {
      const steps = window.history.state?.duelboardLeaveGuard ? -2 : -1;
      window.history.go(steps);
      return;
    }
    router.push(target);
  }

  if (isLoading) {
    return <Loading />;
  }

  if (!group) {
    return <p>Group not found</p>;
  }

  return (
    <>
      <div className="secondary-actions-container page-header-stacked">
        <Link className="back-link" href={"/groups"}>
          <ArrowBackIcon fontSize="small" />
          <span>Back</span>
        </Link>
        <div className="page-header-row">
          <h2 className="page-title">Group {group.id}</h2>
          <StyledButton
            variant="contained"
            onClick={saveGroup}
            disabled={isSaving || !isValid || !isDirty}
            startIcon={
              isSaving ? (
                <CircularProgress size={16} color="info" />
              ) : (
                <SaveIcon />
              )
            }
          >
            Save
          </StyledButton>
        </div>
      </div>
      <div className="group-table">
        <EditableGroupTable
          group={group}
          onGroupChange={setGroup}
          setIsValid={setIsValid}
        />
      </div>

      <UnsavedChangesModal
        open={leaveModalOpen}
        message={
          isValid
            ? "Save this group before you leave. If you leave now, your changes will be lost."
            : "Finish the open bout and save the group before you leave. Otherwise your changes will be lost."
        }
        onClose={() => setLeaveModalOpen(false)}
        onConfirm={confirmLeave}
      />
    </>
  );
}

function pushLeaveGuard() {
  if (window.history.state?.duelboardLeaveGuard) {
    return;
  }
  window.history.pushState(
    { ...window.history.state, duelboardLeaveGuard: true },
    "",
    window.location.href,
  );
}

function leaveHref(event: MouseEvent): string | null {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return null;
  }
  const target = event.target;
  if (!(target instanceof Element)) {
    return null;
  }
  const anchor = target.closest("a");
  if (
    anchor === null ||
    anchor.target === "_blank" ||
    anchor.hasAttribute("download")
  ) {
    return null;
  }
  const href = anchor.getAttribute("href");
  if (href === null || href.startsWith("#")) {
    return null;
  }
  const url = new URL(href, window.location.href);
  if (
    url.origin !== window.location.origin ||
    (url.pathname === window.location.pathname &&
      url.search === window.location.search)
  ) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export default EditableGroupTableView;
