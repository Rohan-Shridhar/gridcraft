import { useState, useRef, useCallback, useEffect, useReducer } from 'react';
import html2canvas from 'html2canvas';
import Header from './Header.jsx';
import Menu from './Menu.jsx';
import Grid from './Grid.jsx';
import Tools from './Tools.jsx';
import Footer from './Footer.jsx';
import Contributors from './Contributors.jsx';
import ErrorPage from './ErrorPage.jsx';
import DashboardShell from './components/DashboardShell.jsx';
import AlbumDetail from './components/AlbumDetail.jsx';
import ArtworkEditor from './components/ArtworkEditor.jsx';
import useSnaps from './hooks/useSnaps.js';
import { getHistoryShortcut } from './utils/historyShortcuts.mjs';
import { artworkHistoryReducer, createArtworkHistory } from './utils/artworkHistory.mjs';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';

const GRID_SIZES = [16, 32, 64, 128];
const DEFAULT_GRID_SIZE = 16;
const DEFAULT_BACKGROUND_COLOR = "transparent";
const EMPTY_CELL = null;

const rgbToHex = (r, g, b) =>
  "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

const getGridGap = (gridSize, showGrid) => {
  if (!showGrid) return 0;
  if (gridSize >= 32) return 0;
  return 2;
};

function parseRoute(pathname) {
  const branch = new URLSearchParams(window.location.search).get("branch") || "master";
  if (pathname === "/dashboard") {
    return { view: "dashboard", album: null, branch };
  }
  const artworkMatch = pathname.match(/^\/albums\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/stories\/([a-zA-Z0-9-]+)\/artworks\/([a-zA-Z0-9-]+)$/);
  if (artworkMatch) {
    return {
      view: "artwork-editor",
      album: { owner: artworkMatch[1], repo: artworkMatch[2] },
      storyId: artworkMatch[3],
      artworkId: artworkMatch[4],
      branch,
    };
  }
  const match = pathname.match(/^\/albums\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/);
  if (match) {
    return { view: "album-detail", album: { owner: match[1], repo: match[2] }, artworkId: null, branch };
  }
  if (pathname === "/" || pathname === "/editor") {
    return { view: "editor", album: null, branch };
  }
  return { view: "404", album: null, artworkId: null, branch };
}

function AppContent({ showToast, toast, dismissToast }) {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [artworkDirty, setArtworkDirty] = useState(false);
  const [storyDirty, setStoryDirty] = useState(false);

  const activeView = route.view;
  const selectedAlbum = route.album;
  const selectedArtworkId = route.artworkId;
  const selectedStoryId = route.storyId;
  const selectedBranch = route.branch || "master";

  const navigateTo = useCallback((view, album = null, artworkId = null, replace = false, branch = "master", storyId = null) => {
    let targetPath = "/";
    if (view === "dashboard") {
      targetPath = "/dashboard";
    } else if (view === "album-detail" && album) {
      targetPath = `/albums/${album.owner}/${album.repo}`;
    } else if (view === "artwork-editor" && album && artworkId) {
      targetPath = `/albums/${album.owner}/${album.repo}/stories/${encodeURIComponent(storyId)}/artworks/${encodeURIComponent(artworkId)}`;
    }
    if ((view === "album-detail" || view === "artwork-editor") && branch !== "master") {
      targetPath += `?branch=${encodeURIComponent(branch)}`;
    }
    if (`${window.location.pathname}${window.location.search}` !== targetPath) {
      if (replace) {
        window.history.replaceState(null, "", targetPath);
      } else {
        window.history.pushState(null, "", targetPath);
      }
    }
    setRoute({ view, album, artworkId, storyId, branch });
  }, []);
  const changeSelectedBranch = useCallback((branch) => {
    if ((activeView === "artwork-editor" && artworkDirty) || storyDirty) {
      if (!window.confirm("Switch branches and discard your unsaved changes?")) return;
    }
    navigateTo(activeView, selectedAlbum, selectedArtworkId, false, branch, selectedStoryId);
  }, [activeView, artworkDirty, storyDirty, navigateTo, selectedAlbum, selectedArtworkId, selectedStoryId]);
  const navigateFromHeader = useCallback((view) => {
    if (
      ((activeView === "artwork-editor" && artworkDirty) || storyDirty) &&
      !window.confirm("Leave this page? Any unsaved changes will be lost.")
    ) return;
    navigateTo(view);
  }, [activeView, artworkDirty, storyDirty, navigateTo]);
  const logoutFromHeader = useCallback(() => {
    if (
      ((activeView === "artwork-editor" && artworkDirty) || storyDirty) &&
      !window.confirm("Sign out and leave this page? Any unsaved changes will be lost.")
    ) return;
    logout();
  }, [activeView, artworkDirty, storyDirty, logout]);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = parseRoute(window.location.pathname);
      if ((route.view === "artwork-editor" && artworkDirty) || storyDirty) {
        const leave = window.confirm("Leave this page? Any unsaved changes will be lost.");
        if (!leave) {
          const currentPath = route.view === "artwork-editor"
            ? `/albums/${route.album.owner}/${route.album.repo}/stories/${encodeURIComponent(route.storyId)}/artworks/${encodeURIComponent(route.artworkId)}`
            : `/albums/${route.album.owner}/${route.album.repo}`;
          const branchQuery = route.branch && route.branch !== "master" ? `?branch=${encodeURIComponent(route.branch)}` : "";
          window.history.pushState(null, "", `${currentPath}${branchQuery}`);
          return;
        }
      }
      setRoute(nextRoute);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [route, artworkDirty, storyDirty]);

  const [gridSize, setGridSize] = useState(DEFAULT_GRID_SIZE);
  const [{ cells, history, future }, dispatchCanvas] = useReducer(
    artworkHistoryReducer,
    DEFAULT_GRID_SIZE,
    (size) => createArtworkHistory(Array(size * size).fill(EMPTY_CELL))
  );

  const [selectedColor, setSelectedColor] = useState("#e63946");
  const [backgroundColor, setBackgroundColor] = useState(DEFAULT_BACKGROUND_COLOR);
  const [isEraser, setIsEraser] = useState(false);
  const [isFill, setIsFill] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(
    window.innerWidth < 768 || window.innerHeight < 768
  );

  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem("gridcraft:theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        return savedTheme === "dark";
      }
    } catch {
      // Storage may be unavailable in private or restricted browsing contexts.
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.body.classList.toggle("light-theme", !isDarkTheme);
    try {
      localStorage.setItem("gridcraft:theme", isDarkTheme ? "dark" : "light");
    } catch {
      // The theme can still change when storage is unavailable.
    }
  }, [isDarkTheme]);

  const toggleTheme = () => {
    setIsDarkTheme((prev) => !prev);
  };

  const fileInputRef = useRef(null);

  const handleKeyPress = useCallback((event) => {
    if (activeView === "artwork-editor") return;
    if (document.querySelector(".presentation-overlay")) return;

    if (
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable ||
        event.target.matches("input, textarea, select"))
    ) {
      return;
    }

    const eventKey = event.key.toLowerCase();
    const previewToastMsg = "Can't edit while preview";

    // Undo/redo navigate history rather than edit the canvas
    const historyShortcut = getHistoryShortcut(event);
    if (historyShortcut === "undo") {
      event.preventDefault();
      if (history.length) {
        undo();
        showToast("Undo", "success");
      }
      return;
    }
    if (historyShortcut === "redo") {
      event.preventDefault();
      if (future.length) {
        redo();
        showToast("Redo", "success");
      }
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (!showGrid) {
      const isToolShortcut =
        eventKey === "e" ||
        eventKey === "b" ||
        eventKey === "a" ||
        eventKey === "c" ||
        eventKey === "d";

      if (isToolShortcut) {
        showToast(previewToastMsg);
      }
      return;
    }

    if (eventKey === "e") {
      setIsEraser((prev) => {
        const newValue = !prev;
        if (newValue) {
          showToast("Eraser tool selected", "success");
        }
        return newValue;
      });
      setIsFill(false);
    } else if (eventKey === "b") {
      setIsFill((prev) => {
        const newValue = !prev;
        if (newValue) {
          showToast("Fill tool selected", "success");
        }
        return newValue;
      });
      setIsEraser(false);
    } else if (eventKey === "a") {
      setIsEraser(false);
      setIsFill(false);
      showToast("Paint brush tool selected", "success");
    } else if (eventKey === "c") {
      fillBackground();
      showToast("Background cells filled", "success");
    } else if (eventKey === "d") {
      if (!window.confirm("Clear the entire canvas?")) return;
      clearAll();
      showToast("Canvas cleared", "success");
    }
  }, [history, future, showGrid, activeView, selectedColor]);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyPress);
    return () => {
      document.removeEventListener("keydown", handleKeyPress);
    };
  }, [handleKeyPress]);

  const hasUnsavedChanges =
    (activeView === "artwork-editor" && artworkDirty) ||
    (activeView === "album-detail" && storyDirty) ||
    cells.some((cell) => cell !== EMPTY_CELL) ||
    backgroundColor !== DEFAULT_BACKGROUND_COLOR;

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    // Browsers only permit their own native confirmation for tab close/reload.
    // Custom React dialogs and styled toasts cannot be shown during beforeunload.
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const isMobile = () => {
      if (navigator.userAgentData) {
        return navigator.userAgentData.mobile;
      }
      return /Mobi|Android/i.test(navigator.userAgent);
    };

    if (isMobile()) {
      showToast("Switch to desktop");
    }

    const handleResize = () => {
      setIsSmallScreen(window.innerWidth < 768 || window.innerHeight < 768);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const applySnapshot = useCallback((snap) => {
    setGridSize(snap.gridSize);
    dispatchCanvas({ type: "reset", cells: snap.cells });
    setBackgroundColor(snap.backgroundColor);
  }, []);

  const snaps = useSnaps({
    cells,
    gridSize,
    backgroundColor,
    applySnapshot,
    showToast,
  });

  const changeGridSize = (newSize) => {
    if (newSize === gridSize) return;

    if (
      cells.some((cell) => cell !== EMPTY_CELL) &&
      !window.confirm(
        "Changing grid size will clear your current drawing. Continue?"
      )
    )
      return;

    setGridSize(newSize);
    dispatchCanvas({ type: "reset", cells: Array(newSize * newSize).fill(EMPTY_CELL) });

    showToast(`Grid set to ${newSize}×${newSize}`, "success");
  };

  const triggerImport = () => fileInputRef.current?.click();

  const paintCell = useCallback(
    (index) => {
      if (!showGrid) return;
      dispatchCanvas({
        type: isFill ? "fill" : "paint",
        index,
        color: isEraser ? EMPTY_CELL : selectedColor,
        gridSize,
      });
    },
    [isEraser, isFill, selectedColor, gridSize, showGrid]
  );

  const undo = () => dispatchCanvas({ type: "undo" });
  const redo = () => dispatchCanvas({ type: "redo" });
  const clearAll = () => dispatchCanvas({ type: "clear" });
  const fillBackground = () => dispatchCanvas({ type: "fillEmpty", color: selectedColor });

  const downloadImage = async () => {
    if (isExporting) return;

    const grid = document.getElementById("pixel-grid");
    if (!grid) {
      showToast("The canvas could not be found. Please try again.", "error");
      return;
    }

    setIsExporting(true);
    showToast("Preparing your PNG export…", "info");
    grid.classList.add("no-border", "no-gap");

    try {
      const canvas = await html2canvas(grid, {
        backgroundColor: null,
        scale: 8,
      });

      const link = document.createElement("a");
      link.download = "gridcraft.png";
      link.href = canvas.toDataURL("image/png");
      link.click();

      showToast("Your artwork has been exported as gridcraft.png.", "success");
    } catch (error) {
      console.error("Failed to export image", error);
      showToast("We couldn't export your artwork. Please try again.", "error");
    } finally {
      grid.classList.remove("no-border", "no-gap");
      setIsExporting(false);
    }
  };

  const importImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.name.toLowerCase().endsWith(".svg")) {
      showToast("Please choose a valid image file (PNG, JPG, GIF or SVG).", "error");
      return;
    }

    showToast(`Importing ${file.name}…`, "info");

    const reader = new FileReader();

    reader.onerror = () => {
      showToast("We couldn't read that file. Please try another image.", "error");
    };

    reader.onload = (ev) => {
      const img = new Image();

      img.onerror = () => {
        showToast("This image couldn't be opened. Please check the file and try again.", "error");
      };

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = gridSize;
          canvas.height = gridSize;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            throw new Error("Canvas context is unavailable");
          }

          ctx.drawImage(img, 0, 0, gridSize, gridSize);

          const pixels = ctx.getImageData(0, 0, gridSize, gridSize).data;
          const newCells = [];
          const uniqueColors = new Set();

          for (let i = 0; i < gridSize * gridSize; i++) {
            const r = pixels[i * 4];
            const g = pixels[i * 4 + 1];
            const b = pixels[i * 4 + 2];
            const a = pixels[i * 4 + 3];

            uniqueColors.add(`${r}-${g}-${b}`);
            newCells.push(a < 30 ? EMPTY_CELL : rgbToHex(r, g, b));
          }

          if (uniqueColors.size > 80) {
            if (!window.confirm("This image contains many colours and may look simplified on the pixel grid. Continue?")) {
              showToast("Image import cancelled.", "info");
              return;
            }
          }

          dispatchCanvas({ type: "replace", cells: newCells });
          showToast("Image imported successfully. Your canvas is ready!", "success");
        } catch (error) {
          console.error("Failed to import image", error);
          showToast("We couldn't process this image. Try a different PNG, JPG or SVG file.", "error");
        }
      };

      if (!ev.target?.result) {
        showToast("The selected file couldn't be loaded. Please try again.", "error");
        return;
      }
      img.src = ev.target.result;
    };

    try {
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Failed to read image file", error);
      showToast("We couldn't start the image import. Please try again.", "error");
    }
  };

  const isPreview = !showGrid;
  const getGridSizeTitle = (size) => {
    if (isPreview) return "Disabled in preview mode";
    if (gridSize === size) return `Already on ${size}×${size}`;
    return `Switch to ${size}×${size}`;
  };

  if (activeView === "404") {
    return <ErrorPage />;
  }

  return (
    <>
      <Header
        isDarkTheme={isDarkTheme}
        toggleTheme={toggleTheme}
        user={user}
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
        onLogin={login}
        onLogout={logoutFromHeader}
        activeView={activeView}
        setActiveView={navigateFromHeader}
      />

      {toast && (
        <div
          key={toast.id}
          className={`toast toast--${toast.type}`}
          role={toast.type === "error" ? "alert" : "status"}
          aria-live={toast.type === "error" ? "assertive" : "polite"}
          aria-atomic="true"
        >
          <span className={`toast__icon toast__icon--${toast.type}`} aria-hidden="true">
            {toast.type === "success" ? "✓" : toast.type === "error" ? "!" : "i"}
          </span>
          <span className="toast__content">
            <strong className="toast__title">{toast.title}</strong>
            <span className="toast__message">{toast.msg}</span>
          </span>
          <button
            type="button"
            className="toast__close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {activeView === "dashboard" && isAuthenticated ? (
        <>
          <DashboardShell
            user={user}
            onOpenEditor={() => navigateTo("editor")}
            onSelectAlbum={(owner, repo) => navigateTo("album-detail", { owner, repo })}
            showToast={showToast}
          />
          <Footer />
        </>
      ) : activeView === "album-detail" && selectedAlbum ? (
        <>
          <AlbumDetail
            owner={selectedAlbum.owner}
            repoName={selectedAlbum.repo}
            branch={selectedBranch}
            currentUserLogin={user?.login}
            localSnaps={snaps.snaps}
            onStoryDirtyChange={setStoryDirty}
            onBranchChange={changeSelectedBranch}
            onBackToDashboard={() => navigateTo("dashboard")}
            onSelectAlbum={(nextOwner, nextRepo) => navigateTo("album-detail", { owner: nextOwner, repo: nextRepo })}
            onOpenEditor={(storyId, artworkId) =>
              navigateTo("artwork-editor", selectedAlbum, artworkId, false, selectedBranch, storyId)
            }
            showToast={showToast}
          />
          <Footer />
        </>
      ) : activeView === "artwork-editor" && selectedAlbum && selectedArtworkId ? (
        <>
          <ArtworkEditor
            key={`${selectedAlbum.owner}/${selectedAlbum.repo}/${selectedStoryId}/${selectedArtworkId}`}
            owner={selectedAlbum.owner}
            repoName={selectedAlbum.repo}
            storyId={selectedStoryId}
            artworkId={selectedArtworkId}
            branch={selectedBranch}
            onBranchChange={changeSelectedBranch}
            onDirtyChange={setArtworkDirty}
            onBack={() => navigateTo("album-detail", selectedAlbum, null, false, selectedBranch)}
            onArtworkChanged={(nextArtworkId) =>
              navigateTo("artwork-editor", selectedAlbum, nextArtworkId, true, selectedBranch, selectedStoryId)
            }
            showToast={showToast}
          />
          <Footer />
        </>
      ) : (
        <>
          <Menu
            downloadImage={downloadImage}
            onImport={triggerImport}
            isExporting={isExporting}
          />
          <input
            type="file"
            accept="image/*,.svg,image/svg+xml"
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={importImage}
          />

          <section className="editor-section" id="editor">
            <div className="section-heading">
              <h2>Pixel editor</h2>
            </div>
            <div className="editor-workspace">
              <main className="canvas-workspace" aria-label="Canvas editor">
                <Grid
                  cells={cells}
                  gridSize={gridSize}
                  showGrid={showGrid}
                  isFill={isFill}
                  isEraser={isEraser}
                  paintCell={paintCell}
                  gridGap={getGridGap(gridSize, showGrid)}
                  backgroundColor={backgroundColor}
                />

                <div className="grid-size-selector">
                  <span className="grid-size-label">Grid:</span>
                  {GRID_SIZES.map((size) => (
                    <button
                      key={size}
                      className={`grid-size-btn${
                        gridSize === size ? " grid-size-btn--active" : ""
                      }${isPreview ? " grid-size-btn--disabled" : ""}`}
                      onClick={() => changeGridSize(size)}
                      disabled={isPreview || gridSize === size}
                      aria-pressed={gridSize === size}
                      title={getGridSizeTitle(size)}
                    >
                      {size}×{size}
                    </button>
                  ))}
                  <button
                    className={`grid-size-btn${!showGrid ? " grid-size-btn--active" : ""}`}
                    onClick={() =>
                      setShowGrid((s) => {
                        const next = !s;
                        showToast(
                          next ? "Preview disabled" : "Preview enabled",
                          "success"
                        );
                        return next;
                      })
                    }
                    aria-label="Preview mode"
                    aria-pressed={!showGrid}
                    title="Toggle grid lines"
                  >
                    <i className="fa-solid fa-eye"></i>
                  </button>
                </div>

                <Tools
                  undo={undo}
                  redo={redo}
                  canUndo={history.length > 0}
                  canRedo={future.length > 0}
                  selectedColor={selectedColor}
                  setSelectedColor={setSelectedColor}
                  isEraser={isEraser}
                  setIsEraser={setIsEraser}
                  isFill={isFill}
                  setIsFill={setIsFill}
                  backgroundColor={backgroundColor}
                  setBackgroundColor={setBackgroundColor}
                  fillBackground={fillBackground}
                  clearAll={clearAll}
                  showToast={showToast}
                  isPreview={isPreview}
                />
              </main>
            </div>
          </section>

          <div id="community">
            <Contributors />
          </div>
          <Footer />
        </>
      )}
    </>
  );
}

function App() {
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);
  const toastIdRef = useRef(0);

  const dismissToast = useCallback(() => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((msg, type = "info") => {
    const safeType = ["success", "error", "info", "warning"].includes(type)
      ? type
      : "info";

    const titles = {
      success: "Completed successfully",
      error: "Something went wrong",
      info: "GridCraft notification",
      warning: "Please take note",
    };

    setToast({
      id: ++toastIdRef.current,
      msg,
      type: safeType,
      title: titles[safeType],
    });

    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    // Keep important errors visible for longer than routine status messages.
    const duration = safeType === "error" ? 6000 : safeType === "warning" ? 5000 : 4000;

    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  return (
    <AuthProvider showToast={showToast}>
      <AppContent
        showToast={showToast}
        toast={toast}
        dismissToast={dismissToast}
      />
    </AuthProvider>
  );
}

export default App;
