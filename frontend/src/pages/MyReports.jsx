// pages/MyReports.jsx
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { issuesAPI, privacyAPI } from "../services/api";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FiArrowUp, FiCalendar, FiTag, FiArrowUpRight, FiEyeOff, FiEye,
  FiTrash2, FiShield, FiAlertTriangle, FiPause, FiSearch,
  FiChevronDown, FiCheckCircle, FiChevronRight,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */

const F = "'Sora', 'DM Sans', sans-serif";

const statusConfig = {
  open:          { label: "Open",        dot: "#f59e0b", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  "in-progress": { label: "In Progress", dot: "#6366f1", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
  resolved:      { label: "Resolved",    dot: "#10b981", bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" },
  closed:        { label: "Closed",      dot: "#94a3b8", bg: "#f8fafc", color: "#475569", border: "#e2e8f0" },
  reported:      { label: "Reported",    dot: "#f59e0b", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
};

const getStatus = (status) =>
  statusConfig[status?.toLowerCase()] || statusConfig["open"];

const fmt = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/* ─────────────────────────────────────────────
   MODAL BASE
───────────────────────────────────────────── */

const Modal = ({ children }) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  return createPortal(
    <div style={{
      position: "fixed", inset: 0, zIndex: 99999,
      background: "rgba(15,14,13,0.65)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px",
      animation: "fadeIn 0.15s ease",
    }}>
      <div style={{
        background: "#fff", borderRadius: 20, padding: "32px",
        maxWidth: 400, width: "100%",
        boxShadow: "0 32px 80px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06)",
        fontFamily: F, animation: "slideUp 0.2s ease",
      }}>
        {children}
      </div>
    </div>,
    document.body
  );
};

/* ─────────────────────────────────────────────
   DEACTIVATE MODAL
───────────────────────────────────────────── */

const DeactivateModal = ({ onConfirm, onCancel, loading }) => (
  <Modal>
    <div style={{ width: 48, height: 48, borderRadius: 14, background: "#fffbeb", border: "1px solid #fde68a", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
      <FiPause size={20} color="#d97706" />
    </div>
    <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0f0e0d", margin: "0 0 8px", letterSpacing: "-0.03em" }}>Deactivate account?</h3>
    <p style={{ fontSize: 13.5, color: "#6b7280", margin: "0 0 16px", lineHeight: 1.7 }}>Your account will be temporarily disabled. You can log back in anytime to reactivate.</p>
    <ul style={{ fontSize: 12.5, color: "#9ca3af", margin: "0 0 28px", paddingLeft: 18, lineHeight: 2 }}>
      <li>You'll be logged out immediately</li>
      <li>Your reports will remain visible</li>
    </ul>
    <div style={{ display: "flex", gap: 10 }}>
      <button onClick={onCancel} disabled={loading} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "1px solid #e5e7eb", background: "#f9fafb", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer", fontFamily: F, transition: "all 0.15s" }}>Cancel</button>
      <button onClick={onConfirm} disabled={loading} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "none", background: loading ? "#fde68a" : "#f59e0b", fontSize: 13, fontWeight: 600, color: "#fff", cursor: loading ? "not-allowed" : "pointer", fontFamily: F, transition: "all 0.15s" }}>
        {loading ? "Deactivating…" : "Deactivate"}
      </button>
    </div>
  </Modal>
);

/* ─────────────────────────────────────────────
   DELETE MODAL
───────────────────────────────────────────── */

const DeleteModal = ({ onConfirm, onCancel, loading }) => (
  <Modal>
    <div style={{ width: 48, height: 48, borderRadius: 14, background: "#fef2f2", border: "1px solid #fecaca", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
      <FiAlertTriangle size={20} color="#dc2626" />
    </div>
    <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0f0e0d", margin: "0 0 8px", letterSpacing: "-0.03em" }}>Delete account?</h3>
    <p style={{ fontSize: 13.5, color: "#6b7280", margin: "0 0 16px", lineHeight: 1.7 }}>This action <strong>cannot be undone</strong>. Your account will be permanently deactivated.</p>
    <ul style={{ fontSize: 12.5, color: "#9ca3af", margin: "0 0 28px", paddingLeft: 18, lineHeight: 2 }}>
      <li>Your name will be anonymized on all past reports</li>
      <li>Your issues will remain visible to help the community</li>
    </ul>
    <div style={{ display: "flex", gap: 10 }}>
      <button onClick={onCancel} disabled={loading} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "1px solid #e5e7eb", background: "#f9fafb", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer", fontFamily: F, transition: "all 0.15s" }}>Cancel</button>
      <button onClick={onConfirm} disabled={loading} style={{ flex: 1, padding: "10px 0", borderRadius: 10, border: "none", background: loading ? "#fca5a5" : "#ef4444", fontSize: 13, fontWeight: 600, color: "#fff", cursor: loading ? "not-allowed" : "pointer", fontFamily: F, transition: "all 0.15s" }}>
        {loading ? "Deleting…" : "Delete account"}
      </button>
    </div>
  </Modal>
);

/* ─────────────────────────────────────────────
   PRIVACY SETTINGS SIDEBAR
───────────────────────────────────────────── */

const PrivacySettings = ({ user, onLogout, updateUser }) => {
  const [isAnonymous, setIsAnonymous]                 = useState(user?.isAnonymous ?? false);
  const [anonLoading, setAnonLoading]                 = useState(false);
  const [anonMsg, setAnonMsg]                         = useState(null);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivateLoading, setDeactivateLoading]     = useState(false);
  const [showDeleteModal, setShowDeleteModal]         = useState(false);
  const [deleteLoading, setDeleteLoading]             = useState(false);

  const handleToggleAnonymous = async () => {
    setAnonLoading(true); setAnonMsg(null);
    try {
      const res = await privacyAPI.updateAnonymousMode();
      setIsAnonymous(res.data.isAnonymous);
      updateUser({ isAnonymous: res.data.isAnonymous });
      setAnonMsg({ type: "success", text: res.data.message });
    } catch (err) {
      setAnonMsg({ type: "error", text: err.response?.data?.message || "Something went wrong." });
    } finally {
      setAnonLoading(false);
      setTimeout(() => setAnonMsg(null), 4000);
    }
  };

  const handleDeactivateAccount = async () => {
    setDeactivateLoading(true);
    try {
      await privacyAPI.deactivateAccount();
      onLogout();
    } catch (err) {
      setShowDeactivateModal(false);
      alert(err.response?.data?.message || "Deactivation failed. Please try again.");
    } finally {
      localStorage.removeItem("token");
      setDeactivateLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await privacyAPI.deleteAccount();
      onLogout();
    } catch (err) {
      setShowDeleteModal(false);
      alert(err.response?.data?.message || "Deletion failed. Please try again.");
    } finally {
      localStorage.removeItem("token");
      setDeleteLoading(false);
    }
  };

  return (
    <>
      {showDeactivateModal && <DeactivateModal onConfirm={handleDeactivateAccount} onCancel={() => setShowDeactivateModal(false)} loading={deactivateLoading} />}
      {showDeleteModal && <DeleteModal onConfirm={handleDeleteAccount} onCancel={() => setShowDeleteModal(false)} loading={deleteLoading} />}

      {/* Section label */}
      <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c4bfb8", margin: "0 0 14px", fontFamily: F }}>
        Privacy &amp; Account
      </p>

      {/* Anonymous Toggle */}
      <div style={{ background: "#fff", border: "1px solid #f0ede8", borderRadius: 14, padding: "14px 16px", marginBottom: 10, transition: "border-color 0.15s" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: isAnonymous ? "#eef2ff" : "#f5f2ed", border: `1px solid ${isAnonymous ? "#c7d2fe" : "#ede9e3"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {isAnonymous ? <FiEyeOff size={14} color="#6366f1" /> : <FiEye size={14} color="#9ca3af" />}
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#111", margin: "0 0 2px", letterSpacing: "-0.01em", fontFamily: F }}>Anonymous Mode</p>
              <p style={{ fontSize: 11.5, color: "#9ca3af", margin: 0, lineHeight: 1.4, fontFamily: F }}>
                {isAnonymous ? 'You appear as "Anonymous"' : "Your name shows on reports"}
              </p>
            </div>
          </div>

          {/* Toggle */}
          <button
            onClick={handleToggleAnonymous}
            disabled={anonLoading}
            aria-label="Toggle anonymous mode"
            style={{
              width: 44, height: 24, borderRadius: 12, flexShrink: 0,
              background: isAnonymous ? "#6366f1" : "#e5e7eb",
              border: "none", cursor: anonLoading ? "not-allowed" : "pointer",
              position: "relative", transition: "background 0.22s",
              opacity: anonLoading ? 0.6 : 1,
            }}
          >
            <span style={{
              position: "absolute", top: 3, left: isAnonymous ? 23 : 3,
              width: 18, height: 18, borderRadius: "50%", background: "#fff",
              boxShadow: "0 1px 4px rgba(0,0,0,0.18)", transition: "left 0.22s",
            }} />
          </button>
        </div>

        {anonMsg && (
          <p style={{ fontSize: 11.5, margin: "10px 0 0", fontFamily: F, color: anonMsg.type === "success" ? "#047857" : "#dc2626", background: anonMsg.type === "success" ? "#ecfdf5" : "#fef2f2", padding: "6px 10px", borderRadius: 8 }}>
            {anonMsg.text}
          </p>
        )}
      </div>

      <p style={{ fontSize: 11, color: "#d1ccc6", margin: "0 0 20px 2px", fontFamily: F, lineHeight: 1.5 }}>
        Admins can always see your real identity.
      </p>

      {/* Deactivate */}
      <button
        onClick={() => setShowDeactivateModal(true)}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #fde68a", borderRadius: 12, padding: "12px 14px", cursor: "pointer", fontFamily: F, marginBottom: 8, transition: "background 0.15s", textAlign: "left" }}
        onMouseEnter={e => { e.currentTarget.style.background = "#fffbeb"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; }}
      >
        <div style={{ width: 32, height: 32, borderRadius: 9, background: "#fffbeb", border: "1px solid #fde68a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <FiPause size={13} color="#d97706" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12.5, fontWeight: 600, color: "#92400e", margin: "0 0 1px", letterSpacing: "-0.01em" }}>Deactivate Account</p>
          <p style={{ fontSize: 11, color: "#d97706", margin: 0, opacity: 0.8 }}>Temporary — log in to reactivate</p>
        </div>
        <FiChevronRight size={14} color="#fcd34d" />
      </button>

      {/* Delete */}
      <button
        onClick={() => setShowDeleteModal(true)}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #fecaca", borderRadius: 12, padding: "12px 14px", cursor: "pointer", fontFamily: F, transition: "background 0.15s", textAlign: "left" }}
        onMouseEnter={e => { e.currentTarget.style.background = "#fef2f2"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; }}
      >
        <div style={{ width: 32, height: 32, borderRadius: 9, background: "#fef2f2", border: "1px solid #fecaca", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <FiTrash2 size={13} color="#ef4444" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12.5, fontWeight: 600, color: "#991b1b", margin: "0 0 1px", letterSpacing: "-0.01em" }}>Delete Account</p>
          <p style={{ fontSize: 11, color: "#f87171", margin: 0, opacity: 0.8 }}>Permanent — cannot be undone</p>
        </div>
        <FiChevronRight size={14} color="#fca5a5" />
      </button>
    </>
  );
};

/* ─────────────────────────────────────────────
   STAT CARD
───────────────────────────────────────────── */

const StatCard = ({ label, value, color, bg, border, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      padding: "14px 16px", borderRadius: 14, textAlign: "left", cursor: "pointer",
      background: active ? bg : "#fff",
      border: `1.5px solid ${active ? border : "#f0ede8"}`,
      transition: "all 0.15s", fontFamily: F, outline: "none",
      boxShadow: active ? `0 0 0 3px ${border}40` : "none",
    }}
  >
    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: active ? color : "#c4bfb8", margin: "0 0 6px" }}>
      {label}
    </p>
    <p style={{ fontSize: 26, fontWeight: 700, color: active ? color : "#111", margin: 0, lineHeight: 1, letterSpacing: "-0.04em" }}>
      {value}
    </p>
  </button>
);

/* ─────────────────────────────────────────────
   REPORT ROW
───────────────────────────────────────────── */

const ReportRow = ({ issue, deletingId, onDelete }) => {
  const s = getStatus(issue.status);
  const isDeleting = deletingId === issue._id;
  const canDelete = issue.status !== "resolved";

  return (
    <Link
      to={`/issue/${issue._id}`}
      className="mr-row"
      style={{
        display: "flex", alignItems: "center", gap: 14,
        background: "#fff", border: "1.5px solid #f0ede8",
        borderRadius: 14, padding: "12px 16px 12px 12px",
        textDecoration: "none", transition: "all 0.15s",
        opacity: isDeleting ? 0.45 : 1,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      {/* Thumbnail */}
      <div style={{ width: 48, height: 48, borderRadius: 10, overflow: "hidden", background: "#f5f2ed", flexShrink: 0, border: "1px solid #ede9e3" }}>
        {issue.photos?.length > 0
          ? <img src={issue.photos[0].url} alt="issue" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#d1ccc6", fontSize: 18 }}>◎</div>
        }
      </div>

      {/* Info */}
      <span className="mr-row-title-block" style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: "#111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.02em", fontFamily: F, display: "block" }}>
          {issue.title}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 3, flexWrap: "wrap" }}>
          {issue.status === "resolved" && issue.resolvedAt && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: "#047857", fontFamily: F }}>
              <FiCheckCircle size={9} /> Resolved {fmt(issue.resolvedAt)}
            </span>
          )}
          <span style={{ fontSize: 10.5, color: "#c4bfb8", fontFamily: F }}>
            Updated {fmt(issue.updatedAt)}
          </span>
        </span>
      </span>

      {/* Meta pills */}
      <div className="mr-meta-wrap">
        <span className="mr-pill-cat" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 500, color: "#9ca3af", background: "#f5f2ed", padding: "4px 10px", borderRadius: 20, fontFamily: F, border: "1px solid #ede9e3", whiteSpace: "nowrap" }}>
          <FiTag size={9} /><span style={{ textTransform: "capitalize" }}>{issue.category}</span>
        </span>
        <span className="mr-pill-date" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 500, color: "#9ca3af", background: "#f5f2ed", padding: "4px 10px", borderRadius: 20, fontFamily: F, border: "1px solid #ede9e3", whiteSpace: "nowrap" }}>
          <FiCalendar size={9} />{fmt(issue.createdAt)}
        </span>
        <span className="mr-pill-up" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 500, color: "#9ca3af", background: "#f5f2ed", padding: "4px 10px", borderRadius: 20, fontFamily: F, border: "1px solid #ede9e3", whiteSpace: "nowrap" }}>
          <FiArrowUp size={9} />{issue.upvoteCount || 0}
        </span>

        {/* Status pill */}
        <span className="mr-status-pill" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 10.5, fontWeight: 700, padding: "4px 10px", borderRadius: 20, background: s.bg, color: s.color, border: `1px solid ${s.border}`, fontFamily: F, whiteSpace: "nowrap" }}>
          <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.dot, flexShrink: 0 }} />
          {s.label}
        </span>

        {/* Delete */}
        {canDelete && (
          <button
            className="mr-del-btn"
            onClick={e => onDelete(e, issue._id, issue.title)}
            disabled={isDeleting}
            title="Delete report"
            style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", cursor: isDeleting ? "not-allowed" : "pointer", flexShrink: 0, transition: "all 0.15s" }}
            onMouseEnter={e => { if (!isDeleting) { e.currentTarget.style.background = "#ef4444"; e.currentTarget.style.borderColor = "#ef4444"; e.currentTarget.querySelector("svg").style.color = "#fff"; } }}
            onMouseLeave={e => { e.currentTarget.style.background = "#fef2f2"; e.currentTarget.style.borderColor = "#fecaca"; e.currentTarget.querySelector("svg").style.color = "#ef4444"; }}
          >
            <FiTrash2 size={11} color="#ef4444" />
          </button>
        )}

        <FiArrowUpRight size={14} className="mr-arrow" />
      </div>
    </Link>
  );
};

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */

const MyReports = () => {
  const { user, isAuthenticated, logout, updateUser } = useAuth();
  const { socket } = useSocket();
  const [reports, setReports] = useState([]);
  const [deletingId, setDeletingId] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort,   setSort]   = useState("latest");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mr_filters");
      if (saved) {
        const { search: s, filter: f, sort: so } = JSON.parse(saved);
        setSearch(s  || "");
        setFilter(f  || "all");
        setSort(so   || "latest");
      }
    } catch { /* ignore parse errors */ }
  }, []);

  useEffect(() => {
    localStorage.setItem("mr_filters", JSON.stringify({ search, filter, sort }));
  }, [search, filter, sort]);

  const navigate = useNavigate();

  const fetchReports = useCallback(async () => {
    try {
      const res = await issuesAPI.getMyReports();
      setReports(res.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "citizen") { navigate("/"); return; }
    fetchReports();
  }, [isAuthenticated, user, navigate, fetchReports]);

  useEffect(() => {
    if (!socket) return;
    const onStatusUpdate = ({ issueId, status }) => {
      setReports(prev => prev.map(r => String(r._id) === String(issueId) ? { ...r, status } : r));
    };
    socket.on("issue_status_updated", onStatusUpdate);
    return () => socket.off("issue_status_updated", onStatusUpdate);
  }, [socket]);

  const handleLogout = useCallback(() => {
    if (logout) logout();
    navigate("/");
  }, [logout, navigate]);

  const handleDeleteReport = useCallback(async (e, issueId, issueTitle) => {
    e.preventDefault();
    e.stopPropagation();
    if (deletingId) return;
    setDeletingId(issueId);
    try {
      await issuesAPI.deleteIssue(issueId);
      setReports(prev => prev.filter(r => String(r._id) !== String(issueId)));
      toast.success(`"${issueTitle}" deleted.`);
    } catch (err) {
      console.error("Failed to delete report:", err);
      toast.error("Failed to delete report. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }, [deletingId]);

  const stats = useMemo(() => ({
    total:      reports.length,
    open:       reports.filter(r => r.status === "open" || r.status === "reported").length,
    inProgress: reports.filter(r => r.status === "in-progress").length,
    resolved:   reports.filter(r => r.status === "resolved").length,
  }), [reports]);

  const displayReports = useMemo(() => {
    const filtered = reports.filter(r => {
      const matchesStatus =
        filter === "all" ||
        r.status === filter ||
        (filter === "open" && r.status === "reported");
      const matchesSearch = r.title?.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
    return [...filtered].sort((a, b) => {
      if (sort === "upvotes") return (b.upvoteCount || 0) - (a.upvoteCount || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [reports, filter, search, sort]);

  const selectStyle = {
    appearance: "none", WebkitAppearance: "none",
    padding: "0 30px 0 12px",
    height: 36, borderRadius: 10,
    border: "1.5px solid #f0ede8", background: "#fff",
    fontSize: 12, fontWeight: 600, color: "#555",
    fontFamily: F, cursor: "pointer", outline: "none",
    transition: "border-color 0.15s",
  };

  return (
    <div style={{ background: "#faf9f7", paddingTop: 88, paddingBottom: 80, fontFamily: F, minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&display=swap');

        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }

        .mr-row:hover {
          border-color: #e2ddd8 !important;
          background: #fdfcfb !important;
          box-shadow: 0 4px 16px rgba(0,0,0,0.07) !important;
          transform: translateY(-1px);
        }
        .mr-row:hover .mr-arrow { color: #333 !important; transform: translate(2px, -2px); }
        .mr-arrow { transition: all 0.2s; color: #d1ccc6; }
        .mr-del-btn { opacity: 0; transition: opacity 0.15s; }
        .mr-row:hover .mr-del-btn { opacity: 1; }
        .mr-row { transition: all 0.18s cubic-bezier(0.16,1,0.3,1) !important; }

        select:focus { border-color: #111 !important; }
        input:focus { border-color: #111 !important; outline: none; }

        /* Layout */
        .mr-outer { max-width: 1140px; margin: 0 auto; padding: 0 40px; }
        .mr-cols { display: flex; align-items: stretch; gap: 0; }
        .mr-left { flex: 0 0 65%; min-width: 0; padding-right: 48px; padding-bottom: 48px; }
        .mr-vdivider { width: 1px; background: #f0ede8; flex-shrink: 0; }
        .mr-right { flex: 0 0 35%; min-width: 0; padding-left: 40px; }
        .mr-right-inner { position: sticky; top: calc(88px + 32px); }

        .mr-meta-wrap { display: flex; align-items: center; gap: 6px; flex-shrink: 0; flex-wrap: nowrap; justify-content: flex-end; }
        .mr-status-pill { white-space: nowrap; flex-shrink: 0; }

        /* Responsive tablet */
        @media (max-width: 900px) {
          .mr-outer { padding: 0 24px; }
          .mr-left { flex: 0 0 60%; padding-right: 28px; }
          .mr-right { flex: 0 0 40%; padding-left: 24px; }
          .mr-pill-date { display: none; }
        }

        @media (max-width: 720px) {
          .mr-pill-cat { display: none; }
        }

        /* Responsive mobile */
        @media (max-width: 640px) {
          .mr-outer { padding: 0 16px; }
          .mr-cols { flex-direction: column; }
          .mr-left { flex: none; width: 100%; padding-right: 0; padding-bottom: 0; }
          .mr-vdivider { display: none; }
          .mr-right {
            flex: none; width: 100%; padding-left: 0;
            padding-top: 36px; margin-top: 36px;
            border-top: 1px solid #f0ede8;
          }
          .mr-right-inner { position: static; }
          .mr-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .mr-controls { flex-wrap: wrap !important; }
          .mr-del-btn { opacity: 1 !important; }
          .mr-pill-up { display: none; }
          .mr-row { flex-wrap: wrap; align-items: flex-start; gap: 8px; }
          .mr-row-title-block { flex: 1; min-width: 0; }
          .mr-meta-wrap { width: 100%; justify-content: flex-end; padding-left: 62px; margin-top: -4px; }
        }
      `}</style>

      <div className="mr-outer">
        <div className="mr-cols">

          {/* ── LEFT COLUMN ── */}
          <div className="mr-left">

            {/* Page header */}
            <div style={{ marginBottom: 32 }}>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "#c4bfb8", margin: "0 0 10px", fontFamily: F }}>
                My Reports
              </p>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
                <h1 style={{ fontSize: 30, fontWeight: 800, color: "#0f0e0d", margin: 0, letterSpacing: "-0.04em", lineHeight: 1.1, fontFamily: F }}>
                  Your Issues
                </h1>
                {reports.length > 0 && (
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: "#9ca3af", background: "#f5f2ed", border: "1px solid #ede9e3", padding: "4px 12px", borderRadius: 20, fontFamily: F, flexShrink: 0, marginBottom: 3 }}>
                    {reports.length} issue{reports.length !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
            </div>

            {/* Motivational banner */}
            <div style={{
              background: reports.length > 0 ? "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)" : "#faf9f7",
              border: `1px solid ${reports.length > 0 ? "#a7f3d0" : "#ede9e3"}`,
              borderRadius: 16, padding: "20px 22px", marginBottom: 28,
            }}>
              {reports.length > 0 ? (
                <>
                  <p style={{ fontSize: 16, fontWeight: 700, color: "#0f0e0d", margin: "0 0 6px", letterSpacing: "-0.03em", lineHeight: 1.35, fontFamily: F }}>
                    Most people look away.{" "}
                    <span style={{ color: "#059669" }}>You didn't.</span>
                  </p>
                  <p style={{ fontSize: 13, color: "#6b7280", margin: 0, lineHeight: 1.7, fontFamily: F }}>
                    {reports.length} report{reports.length !== 1 ? "s" : ""} filed — that's {reports.length !== 1 ? `${reports.length} times` : "one time"} you chose to act.{" "}
                    <span style={{ color: "#047857", fontWeight: 600 }}>You're why the city knows.</span>
                  </p>
                </>
              ) : (
                <>
                  <p style={{ fontSize: 16, fontWeight: 700, color: "#0f0e0d", margin: "0 0 6px", letterSpacing: "-0.03em", lineHeight: 1.35, fontFamily: F }}>
                    Everyone's waiting for{" "}
                    <span style={{ color: "#9ca3af", fontStyle: "italic" }}>someone else</span>.
                  </p>
                  <p style={{ fontSize: 13, color: "#9ca3af", margin: 0, lineHeight: 1.7, fontFamily: F }}>
                    That pothole, that broken light — it stays broken until someone speaks up.
                  </p>
                </>
              )}
            </div>

            {/* Stats grid */}
            {reports.length > 0 && (
              <div className="mr-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 24 }}>
                <StatCard label="Total"       value={stats.total}      color="#111"    bg="#f5f2ed" border="#ddd9d3" active={filter === "all"}         onClick={() => setFilter(f => f === "all"         ? "all" : "all")} />
                <StatCard label="Open"        value={stats.open}       color="#b45309" bg="#fffbeb" border="#fde68a" active={filter === "open"}        onClick={() => setFilter(f => f === "open"        ? "all" : "open")} />
                <StatCard label="In Progress" value={stats.inProgress} color="#4338ca" bg="#eef2ff" border="#c7d2fe" active={filter === "in-progress"} onClick={() => setFilter(f => f === "in-progress" ? "all" : "in-progress")} />
                <StatCard label="Resolved"    value={stats.resolved}   color="#047857" bg="#ecfdf5" border="#a7f3d0" active={filter === "resolved"}    onClick={() => setFilter(f => f === "resolved"    ? "all" : "resolved")} />
              </div>
            )}

            {/* Search + Filter + Sort */}
            {reports.length > 0 && (
              <div className="mr-controls" style={{ display: "flex", gap: 8, marginBottom: 18, alignItems: "center" }}>
                {/* Search */}
                <div style={{ position: "relative", flex: 1, minWidth: 140 }}>
                  <FiSearch size={13} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#c4bfb8", pointerEvents: "none" }} />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search reports…"
                    style={{ width: "100%", paddingLeft: 34, paddingRight: 12, height: 36, borderRadius: 10, border: "1.5px solid #f0ede8", background: "#fff", fontSize: 12.5, color: "#111", fontFamily: F, outline: "none", boxSizing: "border-box", transition: "border-color 0.15s" }}
                    onFocus={e => { e.currentTarget.style.borderColor = "#111"; }}
                    onBlur={e => { e.currentTarget.style.borderColor = "#f0ede8"; }}
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#c4bfb8", padding: 0, fontSize: 14, lineHeight: 1 }}
                    >×</button>
                  )}
                </div>

                {/* Filter */}
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <select value={filter} onChange={e => setFilter(e.target.value)} style={selectStyle}>
                    <option value="all">All Status</option>
                    <option value="open">Open</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <FiChevronDown size={11} style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" }} />
                </div>

                {/* Sort */}
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <select value={sort} onChange={e => setSort(e.target.value)} style={selectStyle}>
                    <option value="latest">Latest</option>
                    <option value="upvotes">Most Upvoted</option>
                  </select>
                  <FiChevronDown size={11} style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" }} />
                </div>
              </div>
            )}

            {/* Result count label */}
            {reports.length > 0 && (search || filter !== "all") && displayReports.length > 0 && (
              <p style={{ fontSize: 11.5, color: "#c4bfb8", margin: "0 0 12px", fontFamily: F }}>
                Showing <strong style={{ color: "#9ca3af" }}>{displayReports.length}</strong> of {reports.length} reports
              </p>
            )}

            {/* Empty — no reports at all */}
            {reports.length === 0 && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px", border: "1.5px dashed #ede9e3", borderRadius: 18, background: "#fff" }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: "#f5f2ed", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, fontSize: 24, color: "#c4bfb8" }}>◎</div>
                <p style={{ fontSize: 14, fontWeight: 700, color: "#555", margin: "0 0 6px", fontFamily: F, letterSpacing: "-0.02em" }}>No reports yet</p>
                <p style={{ fontSize: 12.5, color: "#c4bfb8", margin: "0 0 20px", fontFamily: F }}>Issues you report will appear here</p>
                <Link
                  to="/report"
                  style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 10, background: "#0f0e0d", color: "#fff", fontSize: 13, fontWeight: 600, textDecoration: "none", fontFamily: F, transition: "background 0.15s", letterSpacing: "-0.01em" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#2d2926"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#0f0e0d"; }}
                >
                  <FiArrowUpRight size={13} /> File your first report
                </Link>
              </div>
            )}

            {/* Empty — no results after filter */}
            {reports.length > 0 && displayReports.length === 0 && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "44px 20px", border: "1.5px dashed #ede9e3", borderRadius: 18, background: "#fff" }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: "#555", margin: "0 0 6px", fontFamily: F, letterSpacing: "-0.02em" }}>No matching reports</p>
                <p style={{ fontSize: 12.5, color: "#c4bfb8", margin: "0 0 16px", fontFamily: F }}>Try adjusting your search or filter.</p>
                <button
                  onClick={() => { setSearch(""); setFilter("all"); }}
                  style={{ fontSize: 12.5, fontWeight: 600, color: "#555", background: "#f5f2ed", border: "1px solid #ede9e3", borderRadius: 9, padding: "7px 16px", cursor: "pointer", fontFamily: F, transition: "background 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#ede9e3"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#f5f2ed"; }}
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* Report list */}
            {displayReports.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {displayReports.map(issue => (
                  <ReportRow
                    key={issue._id}
                    issue={issue}
                    deletingId={deletingId}
                    onDelete={handleDeleteReport}
                  />
                ))}
              </div>
            )}
          </div>

          {/* ── VERTICAL DIVIDER ── */}
          <div className="mr-vdivider" />

          {/* ── RIGHT COLUMN ── */}
          <div className="mr-right">
            <div className="mr-right-inner">
              <PrivacySettings user={user} onLogout={handleLogout} updateUser={updateUser} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default MyReports;