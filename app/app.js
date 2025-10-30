let workspaces = {};
let folders = {};
let currentId = null;
let currentBackground = "gradient.jpg";
let selectedTabIndex = -1;
let recentTabs = []; // Track last 10 tabs visited across all workspaces

// Logo cache to avoid repeated requests
const logoCache = new Map();

// Function to clear logo cache (useful for debugging or memory management)
function clearLogoCache() {
  logoCache.clear();
}

// Custom Popup System
class CustomPopup {
  constructor() {
    this.popup = document.getElementById('customPopup');
    this.title = document.getElementById('popupTitle');
    this.icon = document.getElementById('popupIcon');
    this.label = document.getElementById('popupLabel');
    this.input = document.getElementById('popupInput');
    this.cancelBtn = document.getElementById('popupCancelBtn');
    this.confirmBtn = document.getElementById('popupConfirmBtn');
    this.closeBtn = document.getElementById('closePopupBtn');
    this.backdrop = document.querySelector('.popup-backdrop');

    this.resolve = null;
    this.reject = null;

    this.setupEventListeners();
  }

  setupEventListeners() {
    this.cancelBtn.addEventListener('click', () => this.hide(null));
    this.closeBtn.addEventListener('click', () => this.hide(null));
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.hide(null);
    });
    this.confirmBtn.addEventListener('click', () => this.confirm());

    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.confirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.hide(null);
      }
    });
  }

  show(options = {}) {
    return new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;

      // Set popup content
      this.title.textContent = options.title || 'Enter Name';
      this.icon.className = `ri-${options.icon || 'question-line'}`;
      this.label.textContent = options.label || 'Name:';
      this.input.placeholder = options.placeholder || 'Enter name...';
      this.input.value = options.defaultValue || '';

      // Hide input for confirmation dialogs and switch to confirm-mode styling
      if (options.type === 'confirm') {
        this.input.style.display = 'none';
        this.label.style.display = 'none';
        this.input.value = 'CONFIRMED'; // Set a value to allow confirmation
        this.popup.classList.add('confirm-mode');
        // Button labels
        const confirmSpan = this.confirmBtn.querySelector('span');
        if (confirmSpan) confirmSpan.textContent = 'Delete';
        const cancelSpan = this.cancelBtn.querySelector('span');
        if (cancelSpan) cancelSpan.textContent = 'Cancel';
      } else {
        this.input.style.display = 'block';
        this.label.style.display = 'block';
        this.popup.classList.remove('confirm-mode');
        const confirmSpan = this.confirmBtn.querySelector('span');
        if (confirmSpan) confirmSpan.textContent = 'Confirm';
        const cancelSpan = this.cancelBtn.querySelector('span');
        if (cancelSpan) cancelSpan.textContent = 'Cancel';
      }

      // Show popup
      this.popup.classList.add('active');
      if (options.type !== 'confirm') {
        this.input.focus();
        this.input.select();
      }
    });
  }

  hide(result) {
    this.popup.classList.remove('active');
    this.input.value = '';

    if (this.resolve) {
      this.resolve(result);
      this.resolve = null;
      this.reject = null;
    }
  }

  confirm() {
    const value = this.input.value.trim();
    if (value) {
      this.hide(value);
    }
  }
}

// Initialize custom popup
const customPopup = new CustomPopup();

// Helper function to show custom popup (replaces prompt)
function showCustomPrompt(title, defaultValue = '', options = {}) {
  return customPopup.show({
    title,
    defaultValue,
    icon: options.icon || 'question-line',
    label: options.label || 'Name:',
    placeholder: options.placeholder || 'Enter name...'
  });
}

// Helper function to show custom confirmation dialog (replaces confirm)
async function showCustomConfirm(message, options = {}) {
  const result = await customPopup.show({
    title: message,
    icon: options.icon || 'error-warning-line',
    type: 'confirm'
  });
  return result === 'CONFIRMED';
}

// Drag and drop state
let dragState = {
  isDragging: false,
  draggedElement: null,
  draggedData: null,
  dragType: null, // 'tab', 'resource', or 'workspace'
  sourceIndex: -1,
  sourceCategory: null,
  sourceWorkspaceId: null, // ID of dragged workspace
  sourceFolderId: null, // ID of source folder (null if in general)
  floatingCopy: null,
  mouseOffset: { x: 0, y: 0 },
  // Drag candidate (to distinguish click vs drag)
  isDragCandidate: false,
  candidateElement: null,
  candidateType: null, // 'tab', 'resource', or 'workspace'
  candidateData: null,
  candidateSourceIndex: -1,
  candidateSourceCategory: null,
  candidateWorkspaceId: null,
  candidateFolderId: null,
  startX: 0,
  startY: 0,
};
let keybinds = {
  // Workspace Management
  "ctrl+1": "switchWorkspace1",
  "ctrl+2": "switchWorkspace2",
  "ctrl+3": "switchWorkspace3",
  "ctrl+4": "switchWorkspace4",
  "ctrl+5": "switchWorkspace5",
  "ctrl+6": "switchWorkspace6",
  "ctrl+7": "switchWorkspace7",
  "ctrl+8": "switchWorkspace8",
  "ctrl+9": "switchWorkspace9",
  "ctrl+n": "newWorkspace",
  "ctrl+shift+n": "newFolder",
  "ctrl+w": "closeCurrentWorkspaceTabs",
  "ctrl+shift+w": "closeAllTabs",

  // Tab Operations
  "ctrl+t": "openNewTab",
  "ctrl+shift+t": "saveCurrentTab",
  "ctrl+k": "quickSearch",
  delete: "closeSelectedTab",
  enter: "openSelectedTab",

  // Resource Management
  "ctrl+shift+c": "newResourceCategory",
  "ctrl+shift+o": "openAllResources",
  "ctrl+b": "bookmarkCurrentTab",

  // Interface
  "ctrl+,": "openSettings",
  escape: "closeModals",
  "ctrl+/": "showKeybindHelp",
  f1: "toggleKeybindHelp",
};

// Load saved workspaces & last opened workspace
chrome.storage.local.get(
  [
    "workspaces",
    "folders",
    "lastWorkspaceId",
    "currentBackground",
    "grainOpacity",
    "backgroundBlur",
    "recentTabs",
    "favoriteTabs",
  ],
  (data) => {
    workspaces = data.workspaces || {};
    folders = data.folders || {};
    currentBackground = data.currentBackground || "gradient.jpg";
    recentTabs = data.recentTabs || [];
    favoriteTabs = data.favoriteTabs || [];

    // Load the saved background
    loadBackground(currentBackground);

    // Load saved background control values
    const grainOpacity = data.grainOpacity || 10;
    const backgroundBlur = data.backgroundBlur || 0;

    // Apply grain opacity
    const grainElement = document.querySelector(".noise");
    if (grainElement) {
      grainElement.style.opacity = grainOpacity / 100;
    }

    // Apply background blur
    const gradientElement = document.querySelector(".gradient");
    if (gradientElement) {
      gradientElement.style.filter = `brightness(0.5) blur(${backgroundBlur}px)`;
    }

    // Migrate old workspace structure to new resource categories structure
    for (const id in workspaces) {
      const ws = workspaces[id];
      if (ws.resources && !ws.resourceCategories) {
        ws.resourceCategories = {
          General: ws.resources,
        };
        delete ws.resources;
      } else if (!ws.resourceCategories) {
        ws.resourceCategories = {
          General: [],
        };
      }

      // Ensure folderId property exists (migrate existing workspaces to General)
      if (ws.folderId === undefined) {
        ws.folderId = null; // null means in General (no folder)
      }

      // Ensure categoryStates property exists
      if (!ws.categoryStates) {
        ws.categoryStates = {};
        // Set all existing categories to expanded (false)
        Object.keys(ws.resourceCategories || {}).forEach((categoryName) => {
          ws.categoryStates[categoryName] = false;
        });
      }
    }

    // Save migrated data
    saveData();

    if (data.lastWorkspaceId && workspaces[data.lastWorkspaceId]) {
      loadWorkspace(data.lastWorkspaceId, true);
    } else {
      renderWorkspaceList();
      updateSectionButtons();
    }
  }
);

// React to workspace updates from other sources
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.workspaces) {
    chrome.storage.local.get("workspaces", (data) => {
      workspaces = data.workspaces || {};
      renderWorkspaceList();
      renderWorkspaceTabs();
    });
  }
});

// Track tab activation to build recent tabs list
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab && !tab.url.includes("app/index.html")) {
      // Find which workspace this tab belongs to
      let foundWorkspaceId = null;
      Object.keys(workspaces).forEach((workspaceId) => {
        const ws = workspaces[workspaceId];
        if (ws.tabs && ws.tabs.some((t) => t.url === tab.url)) {
          foundWorkspaceId = workspaceId;
        }
        if (ws.resourceCategories) {
          Object.keys(ws.resourceCategories).forEach((category) => {
            if (
              ws.resourceCategories[category].some((r) => r.url === tab.url)
            ) {
              foundWorkspaceId = workspaceId;
            }
          });
        }
      });

      if (foundWorkspaceId) {
        addToRecentTabs(tab, foundWorkspaceId);
      }
    }
  });
});

function saveData() {
  chrome.storage.local.set({ workspaces, folders, recentTabs });
}

// Backup and restore functionality
function exportData() {
  const dataToExport = {
    workspaces,
    folders,
    recentTabs,
    currentBackground,
    grainOpacity: document.querySelector("#grainOpacitySlider")?.value || 10,
    backgroundBlur: document.querySelector("#backgroundBlurSlider")?.value || 0,
    exportDate: new Date().toISOString(),
    version: "1.1",
  };

  const dataStr = JSON.stringify(dataToExport, null, 2);
  const dataBlob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(dataBlob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `YATM-backup-${new Date().toISOString().split("T")[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importData() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target.result);

        // Validate the imported data structure
        if (!importedData.workspaces || !importedData.folders) {
          alert("Invalid backup file format");
          return;
        }

        // Ask for confirmation
        const confirmed = await showCustomConfirm("This will replace all current data. Are you sure?", {
          icon: 'error-warning-line'
        });
        if (confirmed) {
          workspaces = importedData.workspaces || {};
          folders = importedData.folders || {};
          recentTabs = importedData.recentTabs || [];

          // Restore settings if available
          if (importedData.currentBackground) {
            currentBackground = importedData.currentBackground;
            loadBackground(currentBackground);
          }

          if (importedData.grainOpacity) {
            const grainSlider = document.querySelector("#grainOpacitySlider");
            if (grainSlider) {
              grainSlider.value = importedData.grainOpacity;
              grainSlider.nextElementSibling.textContent = `${importedData.grainOpacity}%`;
            }
          }

          if (importedData.backgroundBlur) {
            const blurSlider = document.querySelector("#backgroundBlurSlider");
            if (blurSlider) {
              blurSlider.value = importedData.backgroundBlur;
              blurSlider.nextElementSibling.textContent = `${importedData.backgroundBlur}px`;
            }
          }

          saveData();
          renderWorkspaceList();
          renderWorkspaceTabs();
          updateSectionButtons();

          alert("Data imported successfully!");
        }
      } catch (error) {
        alert("Error importing data: " + error.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function addToRecentTabs(tab, workspaceId) {
  const tabWithWorkspace = {
    ...tab,
    workspaceId: workspaceId,
    timestamp: Date.now(),
  };

  // Remove if already exists
  recentTabs = recentTabs.filter((t) => t.url !== tab.url);

  // Add to beginning
  recentTabs.unshift(tabWithWorkspace);

  // Keep only last 10
  recentTabs = recentTabs.slice(0, 10);

  // Save to storage
  chrome.storage.local.set({ recentTabs });
}

// Favorite tabs management
let favoriteTabs = [];

function toggleTabFavorite(tabUrl) {
  const isCurrentlyFavorite = favoriteTabs.some((tab) => tab.url === tabUrl);

  if (isCurrentlyFavorite) {
    // Remove from favorites
    favoriteTabs = favoriteTabs.filter((tab) => tab.url !== tabUrl);
  } else {
    // Add to favorites
    const tab = findTabByUrl(tabUrl);
    if (tab) {
      // Ensure we have the correct workspace ID
      const workspaceId = tab.workspaceId || currentId;
      favoriteTabs.push({
        ...tab,
        workspaceId: workspaceId,
        isFavorite: true,
        timestamp: Date.now(),
      });
    }
  }

  // Update storage
  chrome.storage.local.set({ favoriteTabs });

  // Update the tab's isFavorite property in the current workspace
  if (currentId && workspaces[currentId]) {
    const ws = workspaces[currentId];
    if (ws.tabs) {
      const tab = ws.tabs.find((t) => t.url === tabUrl);
      if (tab) {
        tab.isFavorite = !isCurrentlyFavorite;
        saveData();
      }
    }
  }

  // Re-render tabs to update heart icons
  renderWorkspaceTabs();
}

function findTabByUrl(url) {
  // Search in current workspace first
  if (currentId && workspaces[currentId] && workspaces[currentId].tabs) {
    const tab = workspaces[currentId].tabs.find((t) => t.url === url);
    if (tab) {
      return { ...tab, workspaceId: currentId };
    }
  }

  // Search in all workspaces
  for (const workspaceId of Object.keys(workspaces)) {
    const ws = workspaces[workspaceId];
    if (ws.tabs) {
      const tab = ws.tabs.find((t) => t.url === url);
      if (tab) {
        return { ...tab, workspaceId: workspaceId };
      }
    }
  }

  return null;
}

function getWorkspaceName(workspaceId) {
  if (!workspaceId || !workspaces[workspaceId]) return "Unknown";
  return workspaces[workspaceId].name;
}

function getRecentWorkspaces() {
  // Get all workspaces except current one, sorted by last access
  const workspaceList = Object.keys(workspaces)
    .filter((id) => id !== currentId)
    .map((id) => ({
      id,
      name: workspaces[id].name,
      lastAccess: workspaces[id].lastAccess || 0,
    }))
    .sort((a, b) => b.lastAccess - a.lastAccess)
    .slice(0, 5); // Show top 5 recent workspaces

  return workspaceList;
}

function updateWorkspaceTitle(ws) {
  const folderName = ws.folderId ? folders[ws.folderId]?.name : null;

  if (folderName) {
    document.getElementById("workspaceTitle").innerHTML = `
      <i class="ri-folder-fill" style="margin-right: 8px;"></i>${folderName}
      <i class="ri-arrow-right-s-line" style="margin: 0 8px;"></i>
      <i class="ri-window-2-fill" style="margin-right: 8px;"></i>${ws.name}
    `;
  } else {
    document.getElementById("workspaceTitle").innerHTML = `
      <i class="ri-window-2-fill" style="margin-right: 8px;"></i>${ws.name}
    `;
  }
}

function updateSectionButtons() {
  const addCategoryBtn = document.getElementById("addResourceCategory");
  const closeAllTabsBtn = document.getElementById("closeAllTabsBtn");

  if (addCategoryBtn && closeAllTabsBtn) {
    addCategoryBtn.style.display = currentId ? "block" : "none";
    closeAllTabsBtn.style.display = currentId ? "block" : "none";
  }
}

function renderWorkspaceList() {
  const list = document.getElementById("workspaceList");
  list.innerHTML = "";

  // First, render workspaces not in folders (General)
  const generalWorkspaces = Object.keys(workspaces).filter(id => {
    return workspaces[id].folderId === null;
  }).sort((a, b) => {
    // Sort by workspace ID (timestamp-based, so older first)
    return a.localeCompare(b);
  });

  for (const id of generalWorkspaces) {
    const ws = workspaces[id];
    const li = createWorkspaceItem(id, ws);
    list.appendChild(li);
  }

  // Then, render folders with their workspaces
  const sortedFolders = Object.keys(folders).sort((a, b) => {
    return a.localeCompare(b);
  });

  for (const folderId of sortedFolders) {
    const folder = folders[folderId];
    const folderDiv = createFolderItem(folderId, folder);
    list.appendChild(folderDiv);
  }
}

function createWorkspaceItem(id, ws) {
  const li = document.createElement("li");
  li.setAttribute("data-workspace-id", id);
  li.setAttribute("data-folder-id", ws.folderId || "");

  const workspaceName = document.createElement("span");
  const iconClass = id === currentId ? "ri-window-2-fill" : "ri-window-2-line";
  workspaceName.innerHTML = `<i class="${iconClass}" style="margin-right: 8px;"></i>${ws.name}`;

  // Make the entire li clickable (but allow drag)
  li.onclick = (e) => {
    // Don't trigger if clicking on buttons
    if (!e.target.closest("button")) {
      loadWorkspace(id);
    }
  };

  // Create settings button for workspace
  const settingsBtn = createIconButton("more-2-line", () => {
    const menuItems = [
      { name: "Rename", icon: "edit-fill", action: "rename" },
      { name: "Move to Folder", icon: "folder-2-line", action: "move" },
      { name: "Delete", icon: "delete-bin-5-fill", action: "delete" },
    ];

    showSettingsPopup(settingsBtn, menuItems, async (action) => {
      switch (action) {
        case "move":
          showFolderPopup(settingsBtn, id, (folderId) => {
            ws.folderId = folderId;
            saveData();
            renderWorkspaceList();
            if (id === currentId) {
              updateWorkspaceTitle(ws);
            }
          });
          break;
        case "rename":
          const newName = await showCustomPrompt("Rename Workspace", ws.name, {
            icon: 'edit-line',
            label: 'Workspace Name:',
            placeholder: 'Enter workspace name...'
          });
          if (newName) {
            ws.name = newName;
            saveData();
            renderWorkspaceList();
            if (id === currentId) {
              updateWorkspaceTitle(ws);
            }
          }
          break;
        case "delete":
          deleteWorkspace(id);
          break;
      }
    });
  });

  // Style the workspace item
  if (id === currentId) {
    li.style.background = "rgba(255, 255, 255, 0.15)";
    li.style.outline = "1px solid rgba(255, 255, 255, 0.4)";
    li.style.opacity = "1";
  }

  // Layout: workspace name - settings button
  li.append(workspaceName, settingsBtn);
  return li;
}

function createFolderItem(folderId, folder) {
  const folderDiv = document.createElement("div");
  folderDiv.className = "folder-container";
  folderDiv.setAttribute("data-folder-id", folderId);

  // Folder header
  const folderHeader = document.createElement("div");
  folderHeader.className = "folder-header";

  const folderToggle = createIconButton(
    folder.collapsed ? "arrow-right-s-line" : "arrow-down-s-line",
    () => {
      toggleFolder(folderId);
    }
  );

  const folderName = document.createElement("span");
  folderName.innerHTML = `<i class="ri-folder-fill" style="margin-right: 8px;"></i>${folder.name}`;

  // Make the entire folder header clickable
  folderHeader.onclick = (e) => {
    // Don't trigger if clicking on buttons
    if (!e.target.closest("button")) {
      toggleFolder(folderId);
    }
  };

  const settingsBtn = createIconButton("more-2-line", () => {
    const menuItems = [
      { name: "Rename", icon: "edit-fill", action: "rename" },
      { name: "Delete", icon: "delete-bin-5-fill", action: "delete" },
    ];

    showSettingsPopup(settingsBtn, menuItems, async (action) => {
      switch (action) {
        case "rename":
          renameFolder(folderId);
          break;
        case "delete":
          await deleteFolder(folderId);
          break;
      }
    });
  });

  folderHeader.append(folderToggle, folderName, settingsBtn);

  // Check if folder contains current workspace
  const workspacesInFolder = Object.keys(workspaces).filter(id => {
    return workspaces[id].folderId === folderId;
  });
  const containsCurrentWorkspace = workspacesInFolder.includes(currentId);

  if (containsCurrentWorkspace) {
    folderHeader.classList.add("folder-active");
  }

  // Folder content (workspaces)
  const folderContent = document.createElement("div");
  folderContent.className = "folder-content";
  folderContent.style.display = folder.collapsed ? "none" : "block";

  // Add workspaces in this folder, sorted by ID (creation time)
  const sortedWorkspaces = workspacesInFolder.sort((a, b) => {
    // Sort by workspace ID (timestamp-based, so older first)
    return a.localeCompare(b);
  });

  for (const id of sortedWorkspaces) {
    const ws = workspaces[id];
    const li = createWorkspaceItem(id, ws);
    folderContent.appendChild(li);
  }

  folderDiv.append(folderHeader, folderContent);
  return folderDiv;
}

function createIconButton(icon, handler) {
  const btn = document.createElement("button");
  btn.innerHTML = `<i class="ri-${icon}"></i>`;
  btn.onclick = (e) => {
    e.stopPropagation();
    handler();
  };
  return btn;
}

function createTextButton(text, icon, handler) {
  const btn = document.createElement("button");
  btn.innerHTML = `<span>${text}</span><i class="ri-${icon}"></i>`;
  btn.className = "text-button";
  btn.onclick = (e) => {
    e.stopPropagation();
    handler();
  };
  return btn;
}

function createCategoryPopup(tabUrl, onSelect, currentCategory = null) {
  const popup = document.createElement("div");
  popup.className = "category-popup";

  const ws = workspaces[currentId];
  if (!ws.resourceCategories) return popup;

  Object.keys(ws.resourceCategories).forEach((categoryName) => {
    const categoryItem = document.createElement("div");
    categoryItem.className = "category-item";

    // Apply inline styles to ensure they work
    categoryItem.style.display = "flex";
    categoryItem.style.justifyContent = "space-between";
    categoryItem.style.alignItems = "center";
    categoryItem.style.padding = "12px 16px";
    categoryItem.style.cursor = "pointer";
    categoryItem.style.color = "white";
    categoryItem.style.fontSize = "14px";
    categoryItem.style.fontWeight = "500";
    categoryItem.style.transition = "all 0.3s ease-in-out";
    categoryItem.style.borderRadius = "5px";
    categoryItem.style.margin = "2px 8px";

    const categoryNameSpan = document.createElement("span");
    categoryNameSpan.innerHTML = `<i class="ri-bookmark-line" style="margin-right: 8px;"></i>${categoryName}`;

    // Check if tab is already in this category
    const isInCategory = ws.resourceCategories[categoryName].some(
      (resource) => resource.url === tabUrl
    );
    if (isInCategory) {
      // Update the bookmark icon to filled version
      const bookmarkIcon = categoryNameSpan.querySelector("i");
      bookmarkIcon.className = "ri-bookmark-3-fill";
      categoryItem.classList.add("already-saved");
      categoryItem.style.background = "rgba(76, 175, 80, 0.15)";
      categoryItem.style.color = "#4caf50";
      categoryItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
    }

    // Add hover effect
    categoryItem.addEventListener("mouseenter", () => {
      if (isInCategory) {
        categoryItem.style.background = "rgba(76, 175, 80, 0.25)";
        categoryItem.style.outline = "1px solid rgba(76, 175, 80, 0.5)";
      } else {
        categoryItem.style.background = "rgba(255, 255, 255, 0.1)";
        categoryItem.style.backdropFilter = "blur(5px)";
      }
    });

    categoryItem.addEventListener("mouseleave", () => {
      if (isInCategory) {
        categoryItem.style.background = "rgba(76, 175, 80, 0.15)";
        categoryItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
      } else {
        categoryItem.style.background = "transparent";
        categoryItem.style.backdropFilter = "none";
      }
    });

    categoryItem.append(categoryNameSpan);

    categoryItem.onclick = (e) => {
      e.stopPropagation();
      onSelect(categoryName);
      popup.remove();
    };

    popup.appendChild(categoryItem);
  });

  return popup;
}

function createFolderPopup(workspaceId, onSelect) {
  const popup = document.createElement("div");
  popup.className = "category-popup";

  // Add General option (no folder)
  const generalItem = document.createElement("div");
  generalItem.className = "category-item";
  generalItem.style.display = "flex";
  generalItem.style.justifyContent = "space-between";
  generalItem.style.alignItems = "center";
  generalItem.style.padding = "12px 16px";
  generalItem.style.cursor = "pointer";
  generalItem.style.color = "white";
  generalItem.style.fontSize = "14px";
  generalItem.style.fontWeight = "500";
  generalItem.style.transition = "all 0.3s ease-in-out";
  generalItem.style.borderRadius = "5px";
  generalItem.style.margin = "2px 8px";

  const generalNameSpan = document.createElement("span");
  generalNameSpan.textContent = "General";
  generalNameSpan.innerHTML =
    '<i class="ri-folder-line" style="margin-right: 8px;"></i>General';

  const generalIndicator = document.createElement("span");
  generalIndicator.className = "category-indicator";
  generalIndicator.style.fontSize = "16px";
  generalIndicator.style.color = "#4caf50";
  generalIndicator.style.fontWeight = "600";

  // Check if workspace is in General
  if (workspaces[workspaceId].folderId === null) {
    generalIndicator.innerHTML = '<i class="ri-check-line"></i>';
    generalItem.classList.add("already-saved");
    generalItem.style.background = "rgba(76, 175, 80, 0.15)";
    generalItem.style.color = "#4caf50";
    generalItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
  }

  generalItem.append(generalNameSpan, generalIndicator);

  // Add hover effects
  generalItem.addEventListener("mouseenter", () => {
    if (workspaces[workspaceId].folderId === null) {
      generalItem.style.background = "rgba(76, 175, 80, 0.25)";
      generalItem.style.outline = "1px solid rgba(76, 175, 80, 0.5)";
    } else {
      generalItem.style.background = "rgba(255, 255, 255, 0.1)";
      generalItem.style.backdropFilter = "blur(5px)";
    }
  });

  generalItem.addEventListener("mouseleave", () => {
    if (workspaces[workspaceId].folderId === null) {
      generalItem.style.background = "rgba(76, 175, 80, 0.15)";
      generalItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
    } else {
      generalItem.style.background = "transparent";
      generalItem.style.backdropFilter = "none";
    }
  });

  generalItem.onclick = (e) => {
    e.stopPropagation();
    onSelect(null);
    popup.remove();
  };
  popup.appendChild(generalItem);

  // Add folder options
  Object.keys(folders).forEach((folderId) => {
    const folderItem = document.createElement("div");
    folderItem.className = "category-item";
    folderItem.style.display = "flex";
    folderItem.style.justifyContent = "space-between";
    folderItem.style.alignItems = "center";
    folderItem.style.padding = "12px 16px";
    folderItem.style.cursor = "pointer";
    folderItem.style.color = "white";
    folderItem.style.fontSize = "14px";
    folderItem.style.fontWeight = "500";
    folderItem.style.transition = "all 0.3s ease-in-out";
    folderItem.style.borderRadius = "5px";
    folderItem.style.margin = "2px 8px";

    const folderNameSpan = document.createElement("span");
    folderNameSpan.innerHTML = `<i class="ri-folder-fill" style="margin-right: 8px;"></i>${folders[folderId].name}`;

    const folderIndicator = document.createElement("span");
    folderIndicator.className = "category-indicator";
    folderIndicator.style.fontSize = "16px";
    folderIndicator.style.color = "#4caf50";
    folderIndicator.style.fontWeight = "600";

    // Check if workspace is in this folder
    if (workspaces[workspaceId].folderId === folderId) {
      folderIndicator.innerHTML = '<i class="ri-check-line"></i>';
      folderItem.classList.add("already-saved");
      folderItem.style.background = "rgba(76, 175, 80, 0.15)";
      folderItem.style.color = "#4caf50";
      folderItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
    }

    folderItem.append(folderNameSpan, folderIndicator);

    // Add hover effects
    folderItem.addEventListener("mouseenter", () => {
      if (workspaces[workspaceId].folderId === folderId) {
        folderItem.style.background = "rgba(76, 175, 80, 0.25)";
        folderItem.style.outline = "1px solid rgba(76, 175, 80, 0.5)";
      } else {
        folderItem.style.background = "rgba(255, 255, 255, 0.1)";
        folderItem.style.backdropFilter = "blur(5px)";
      }
    });

    folderItem.addEventListener("mouseleave", () => {
      if (workspaces[workspaceId].folderId === folderId) {
        folderItem.style.background = "rgba(76, 175, 80, 0.15)";
        folderItem.style.outline = "1px solid rgba(76, 175, 80, 0.3)";
      } else {
        folderItem.style.background = "transparent";
        folderItem.style.backdropFilter = "none";
      }
    });

    folderItem.onclick = (e) => {
      e.stopPropagation();
      onSelect(folderId);
      popup.remove();
    };
    popup.appendChild(folderItem);
  });

  return popup;
}

function createSettingsPopup(items, onSelect) {
  const popup = document.createElement("div");
  popup.className = "category-popup";

  items.forEach((item) => {
    const popupItem = document.createElement("div");
    popupItem.className = "category-item";
    popupItem.style.display = "flex";
    popupItem.style.justifyContent = "space-between";
    popupItem.style.alignItems = "center";
    popupItem.style.padding = "12px 16px";
    popupItem.style.cursor = "pointer";
    popupItem.style.color = "white";
    popupItem.style.fontSize = "14px";
    popupItem.style.fontWeight = "500";
    popupItem.style.transition = "all 0.3s ease-in-out";
    popupItem.style.borderRadius = "5px";
    popupItem.style.margin = "2px 8px";

    const itemNameSpan = document.createElement("span");
    itemNameSpan.innerHTML = `<i class="ri-${item.icon}" style="margin-right: 8px;"></i>${item.name}`;

    popupItem.append(itemNameSpan);

    // Add hover effects
    popupItem.addEventListener("mouseenter", () => {
      popupItem.style.background = "rgba(255, 255, 255, 0.1)";
      popupItem.style.backdropFilter = "blur(5px)";
    });

    popupItem.addEventListener("mouseleave", () => {
      popupItem.style.background = "transparent";
      popupItem.style.backdropFilter = "none";
    });

    popupItem.onclick = (e) => {
      e.stopPropagation();
      onSelect(item.action);
      popup.remove();
    };
    popup.appendChild(popupItem);
  });

  return popup;
}

function showSettingsPopup(button, items, onSelect) {
  // Remove any existing popup
  const existingPopup = document.querySelector(".category-popup");
  if (existingPopup) {
    existingPopup.remove();
  }

  const popup = createSettingsPopup(items, onSelect);

  // Position popup relative to button with overflow prevention
  const rect = button.getBoundingClientRect();
  const popupWidth = 180;
  const viewportWidth = window.innerWidth;

  let leftPosition = rect.left;

  if (leftPosition + popupWidth > viewportWidth) {
    leftPosition = viewportWidth - popupWidth - 10;
  }

  if (leftPosition < 10) {
    leftPosition = 10;
  }

  popup.style.position = "fixed";
  popup.style.top = `${rect.bottom + 5}px`;
  popup.style.left = `${leftPosition}px`;
  popup.style.zIndex = "10000";
  popup.style.background = "rgba(255, 255, 255, 0.05)";
  popup.style.border = "1px solid rgba(255, 255, 255, 0.2)";
  popup.style.borderRadius = "10px";
  popup.style.backdropFilter = "blur(20px)";
  popup.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.3)";
  popup.style.textShadow = "0 0 5px rgba(0, 0, 0, 0.5)";
  popup.style.minWidth = "180px";
  popup.style.padding = "8px 0";

  document.body.appendChild(popup);

  // Close popup when clicking outside
  const closePopup = (e) => {
    if (!popup.contains(e.target) && e.target !== button) {
      popup.remove();
      document.removeEventListener("click", closePopup);
    }
  };

  setTimeout(() => {
    document.addEventListener("click", closePopup);
  }, 0);
}

function showFolderPopup(button, workspaceId, onSelect) {
  // Remove any existing popup
  const existingPopup = document.querySelector(".category-popup");
  if (existingPopup) {
    existingPopup.remove();
  }

  const popup = createFolderPopup(workspaceId, onSelect);

  // Position popup relative to button with overflow prevention
  const rect = button.getBoundingClientRect();
  const popupWidth = 180;
  const viewportWidth = window.innerWidth;

  let leftPosition = rect.left;

  if (leftPosition + popupWidth > viewportWidth) {
    leftPosition = viewportWidth - popupWidth - 10;
  }

  if (leftPosition < 10) {
    leftPosition = 10;
  }

  popup.style.position = "fixed";
  popup.style.top = `${rect.bottom + 5}px`;
  popup.style.left = `${leftPosition}px`;
  popup.style.zIndex = "10000";
  popup.style.background = "rgba(255, 255, 255, 0.05)";
  popup.style.border = "1px solid rgba(255, 255, 255, 0.2)";
  popup.style.borderRadius = "10px";
  popup.style.backdropFilter = "blur(20px)";
  popup.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.3)";
  popup.style.textShadow = "0 0 5px rgba(0, 0, 0, 0.5)";
  popup.style.minWidth = "180px";
  popup.style.padding = "8px 0";

  document.body.appendChild(popup);

  // Close popup when clicking outside
  const closePopup = (e) => {
    if (!popup.contains(e.target) && e.target !== button) {
      popup.remove();
      document.removeEventListener("click", closePopup);
    }
  };

  setTimeout(() => {
    document.addEventListener("click", closePopup);
  }, 0);
}

function showCategoryPopup(button, tabUrl, onSelect, currentCategory = null) {
  // Remove any existing popup
  const existingPopup = document.querySelector(".category-popup");
  if (existingPopup) {
    existingPopup.remove();
  }

  const popup = createCategoryPopup(tabUrl, onSelect, currentCategory);

  // Position popup relative to button with overflow prevention
  const rect = button.getBoundingClientRect();
  const popupWidth = 180; // min-width from CSS
  const viewportWidth = window.innerWidth;

  let leftPosition = rect.left;

  // Check if popup would overflow on the right side
  if (leftPosition + popupWidth > viewportWidth) {
    leftPosition = viewportWidth - popupWidth - 10; // 10px margin from edge
  }

  // Ensure popup doesn't go off the left side
  if (leftPosition < 10) {
    leftPosition = 10;
  }

  popup.style.position = "fixed";
  popup.style.top = `${rect.bottom + 5}px`;
  popup.style.left = `${leftPosition}px`;
  popup.style.zIndex = "10000";

  // Ensure the popup has the proper styling context
  popup.style.background = "rgba(255, 255, 255, 0.05)";
  popup.style.border = "1px solid rgba(255, 255, 255, 0.2)";
  popup.style.borderRadius = "10px";
  popup.style.backdropFilter = "blur(20px)";
  popup.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.3)";
  popup.style.textShadow = "0 0 5px rgba(0, 0, 0, 0.5)";
  popup.style.minWidth = "180px";
  popup.style.padding = "8px 0";

  document.body.appendChild(popup);

  // Close popup when clicking outside
  const closePopup = (e) => {
    if (!popup.contains(e.target) && e.target !== button) {
      popup.remove();
      document.removeEventListener("click", closePopup);
    }
  };

  setTimeout(() => {
    document.addEventListener("click", closePopup);
  }, 0);
}

function loadWorkspace(id, skipOpen = false) {
  if (currentId === id && !skipOpen) return;
  currentId = id;

  chrome.runtime.sendMessage({ type: "setWorkspace", workspaceId: id });
  chrome.storage.local.set({ lastWorkspaceId: id });

  const ws = workspaces[id];
  updateWorkspaceTitle(ws);

  if (!skipOpen) {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (!tab.pinned && !tab.url.includes("app/index.html")) {
          chrome.tabs.remove(tab.id);
        }
      });

      setTimeout(() => {
        ws.tabs.forEach((t) => {
          chrome.tabs.create({ url: t.url, active: false });
        });
      }, 500);
    });
  }

  renderWorkspaceList();
  renderWorkspaceTabs();
  updateSectionButtons();
}

function renderWorkspaceTabs() {
  const tabList = document.getElementById("tabList");
  const resList = document.getElementById("resourceList");
  const ws = workspaces[currentId];

  tabList.innerHTML = "";
  resList.innerHTML = "";

  if ((ws.tabs || []).length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "empty-message";
    emptyMessage.textContent = "No tabs are currently opened";
    tabList.appendChild(emptyMessage);
  } else {
    (ws.tabs || []).forEach((tab, index) => {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#";
      link.textContent = tab.title || tab.url;

      // Prevent default anchor behavior to avoid double clicks
      link.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        openOrActivateTab(tab.url);
      };

      // Make the entire li clickable (but don't duplicate the click handler)
      li.onclick = (e) => {
        // Don't trigger if clicking on buttons or the anchor
        if (!e.target.closest("button") && !e.target.closest("a")) {
          openOrActivateTab(tab.url);
        }
      };

      const closeBtn = createIconButton("close-large-fill", () => {
        closeTabByUrl(tab.url);
        ws.tabs.splice(index, 1);
        saveData();
        renderWorkspaceTabs();
      });

      const settingsBtn = createIconButton("more-2-line", () => {
        const menuItems = [
          { name: "Rename", icon: "edit-fill", action: "rename" },
          { name: "Save to resource", icon: "bookmark-fill", action: "save" },
          { name: "Delete", icon: "delete-bin-5-fill", action: "delete" },
        ];

        showSettingsPopup(settingsBtn, menuItems, async (action) => {
          switch (action) {
            case "rename":
              const newName = await showCustomPrompt("Rename Tab", tab.title || tab.url, {
                icon: 'edit-line',
                label: 'Tab Name:',
                placeholder: 'Enter tab name...'
              });
              if (newName) {
                tab.title = newName;
                saveData();
                renderWorkspaceTabs();
              }
              break;
            case "delete":
              const confirmed = await showCustomConfirm(`Delete tab "${tab.title || tab.url}"?`, {
                icon: 'delete-bin-line'
              });
              if (confirmed) {
                closeTabByUrl(tab.url);
                ws.tabs.splice(index, 1);
                saveData();
                renderWorkspaceTabs();
              }
              break;
            case "save":
              showCategoryPopup(settingsBtn, tab.url, (categoryName) => {
                if (!ws.resourceCategories) {
                  ws.resourceCategories = {};
                }
                if (!ws.resourceCategories[categoryName]) {
                  ws.resourceCategories[categoryName] = [];
                }

                // Check if already in this category
                const alreadyExists = ws.resourceCategories[categoryName].some(
                  (resource) => resource.url === tab.url
                );
                if (!alreadyExists) {
                  ws.resourceCategories[categoryName].push(tab);
                  saveData();
                  renderWorkspaceTabs();
                }
              });
              break;
          }
        });
      });

      const websiteIcon = createFavicon(tab.url);

      // Create heart icon for favorites
      const isCurrentlyFavorite = favoriteTabs.some(
        (favTab) => favTab.url === tab.url
      );
      const heartBtn = createIconButton(
        isCurrentlyFavorite ? "heart-fill" : "heart-line",
        () => {
          toggleTabFavorite(tab.url);
        }
      );
      heartBtn.className = "favorite-btn";
      heartBtn.style.color = isCurrentlyFavorite
        ? "#ff6b6b"
        : "rgba(255, 255, 255, 0.5)";

      // Reorganize layout: close - favicon - name - heart - settings
      li.append(closeBtn, websiteIcon, link, heartBtn, settingsBtn);
      tabList.appendChild(li);
    });
  }

  // Render resource categories
  if (ws.resourceCategories) {
    Object.keys(ws.resourceCategories).forEach((categoryName) => {
      const categoryDiv = document.createElement("div");
      categoryDiv.className = "resource-category";

      const categoryHeader = document.createElement("div");
      categoryHeader.className = "category-header";

      // Add collapsed class if category is collapsed
      if (ws.categoryStates && ws.categoryStates[categoryName]) {
        categoryHeader.classList.add("collapsed");
      }

      const categoryToggle = createIconButton(
        ws.categoryStates && ws.categoryStates[categoryName]
          ? "arrow-right-s-line"
          : "arrow-down-s-line",
        () => {
          toggleCategory(categoryName);
        }
      );

      const categoryTitle = document.createElement("h4");
      categoryTitle.textContent = categoryName;
      categoryTitle.onclick = () => toggleCategory(categoryName);

      const categoryActions = document.createElement("div");
      categoryActions.className = "category-actions";

      const openAllBtn = createTextButton(
        "Open All",
        "external-link-line",
        () => {
          openAllResourcesInCategory(categoryName);
        }
      );

      const renameCategoryBtn = createIconButton("edit-fill", async () => {
        const newName = await showCustomPrompt("Rename Category", categoryName, {
          icon: 'edit-line',
          label: 'Category Name:',
          placeholder: 'Enter category name...'
        });
        if (newName && newName !== categoryName) {
          ws.resourceCategories[newName] = ws.resourceCategories[categoryName];
          ws.categoryStates[newName] = ws.categoryStates[categoryName] || false;
          delete ws.resourceCategories[categoryName];
          delete ws.categoryStates[categoryName];
          saveData();
          renderWorkspaceTabs();
        }
      });

      const deleteCategoryBtn = createIconButton("delete-bin-5-fill", async () => {
        const confirmed = await showCustomConfirm(`Delete category "${categoryName}" and all its resources?`, {
          icon: 'delete-bin-line'
        });
        if (confirmed) {
          delete ws.resourceCategories[categoryName];
          delete ws.categoryStates[categoryName];
          saveData();
          renderWorkspaceTabs();
        }
      });

      categoryActions.append(openAllBtn, renameCategoryBtn, deleteCategoryBtn);
      categoryHeader.append(categoryToggle, categoryTitle, categoryActions);

      const categoryList = document.createElement("ul");
      categoryList.className = "category-resources";
      categoryList.style.display =
        ws.categoryStates && ws.categoryStates[categoryName] ? "none" : "block";

      // Show empty message if category is empty and not collapsed
      if (
        ws.resourceCategories[categoryName].length === 0 &&
        (!ws.categoryStates || !ws.categoryStates[categoryName])
      ) {
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "empty-category-message";
        emptyMessage.innerHTML =
          '<i class="ri-bookmark-line"></i> Add Resources Here';
        categoryList.appendChild(emptyMessage);
      }

      ws.resourceCategories[categoryName].forEach((link, i) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = "#";
        a.textContent = link.title || link.url;

        // Prevent default anchor behavior to avoid double clicks
        a.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          openResourceTab(link.url);
        };

        chrome.tabs.query({}, (tabs) => {
          if (tabs.find((t) => t.url === link.url)) {
            li.classList.add("resource-opened");
          }
        });

        // Make the entire li clickable (but don't duplicate the click handler)
        li.onclick = (e) => {
          // Don't trigger if clicking on buttons or the anchor
          if (!e.target.closest("button") && !e.target.closest("a")) {
            openResourceTab(link.url);
          }
        };

        const settingsBtn = createIconButton("more-2-line", () => {
          const menuItems = [
            { name: "Rename", icon: "edit-fill", action: "rename" },
            { name: "Move Resource", icon: "bookmark-fill", action: "move" },
            { name: "Delete", icon: "delete-bin-5-fill", action: "delete" },
          ];

          showSettingsPopup(settingsBtn, menuItems, async (action) => {
            switch (action) {
              case "rename":
                const newName = await showCustomPrompt("Rename Resource", link.title || link.url, {
                  icon: 'edit-line',
                  label: 'Resource Name:',
                  placeholder: 'Enter resource name...'
                });
                if (newName) {
                  link.title = newName;
                  saveData();
                  renderWorkspaceTabs();
                }
                break;
              case "move":
                showCategoryPopup(
                  settingsBtn,
                  link.url,
                  (targetCategoryName) => {
                    if (targetCategoryName !== categoryName) {
                      ws.resourceCategories[categoryName].splice(i, 1);
                      ws.resourceCategories[targetCategoryName].push(link);
                      saveData();
                      renderWorkspaceTabs();
                    }
                  },
                  categoryName
                );
                break;
              case "delete":
                ws.resourceCategories[categoryName].splice(i, 1);
                saveData();
                renderWorkspaceTabs();
                break;
            }
          });
        });

        const websiteIcon = createFavicon(link.url);

        // Reorganize layout: resource name - settings button
        li.append(websiteIcon, a, settingsBtn);
        categoryList.appendChild(li);
      });

      categoryDiv.append(categoryHeader, categoryList);
      resList.appendChild(categoryDiv);
    });
  }
}

function openOrActivateTab(url) {
  // Prevent multiple calls for the same URL in quick succession
  if (openOrActivateTab.processing && openOrActivateTab.processing.has(url)) {
    return;
  }

  if (!openOrActivateTab.processing) {
    openOrActivateTab.processing = new Set();
  }

  openOrActivateTab.processing.add(url);

  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find((t) => t.url === url);
    if (match) {
      chrome.tabs.update(match.id, { active: true });
      // Track this tab visit
      addToRecentTabs(match, currentId);
      // Clear processing flag
      openOrActivateTab.processing.delete(url);
    } else {
      chrome.tabs.create({ url, active: true }, (newTab) => {
        // Track the new tab immediately after creation
        if (newTab) {
          addToRecentTabs(newTab, currentId);
        }
        // Clear processing flag
        openOrActivateTab.processing.delete(url);
      });
    }
  });
}

function openResourceTab(url) {
  // Prevent multiple calls for the same URL in quick succession
  if (openResourceTab.processing && openResourceTab.processing.has(url)) {
    return;
  }

  if (!openResourceTab.processing) {
    openResourceTab.processing = new Set();
  }

  openResourceTab.processing.add(url);

  chrome.tabs.query({}, (tabs) => {
    const match = tabs.find((t) => t.url === url);
    if (match) {
      // Tab exists, just track the visit but don't focus it
      addToRecentTabs(match, currentId);
      // Clear processing flag
      openResourceTab.processing.delete(url);
    } else {
      // Create new tab without focusing it
      chrome.tabs.create({ url, active: false }, (newTab) => {
        // Track the new tab immediately after creation
        if (newTab) {
          addToRecentTabs(newTab, currentId);
        }
        // Clear processing flag
        openResourceTab.processing.delete(url);
      });
    }
  });
}

function closeTabByUrl(url) {
  chrome.tabs.query({}, (tabs) => {
    const target = tabs.find((t) => t.url === url);
    if (target) chrome.tabs.remove(target.id);
  });
}

function createFavicon(url) {
  const domain = url.startsWith("http") ? new URL(url).hostname : "example.com";

  // Clean domain for better logo matching
  const cleanDomain = domain.replace(/^www\./, '');

  // Check cache first
  if (logoCache.has(cleanDomain)) {
    const cachedLogo = logoCache.get(cleanDomain);
    if (cachedLogo.type === 'img') {
      const img = document.createElement("img");
      img.src = cachedLogo.src;
      img.style.width = "20px";
      img.style.height = "20px";
      img.style.borderRadius = "4px";
      img.style.objectFit = "contain";
      return img;
    } else {
      const icon = document.createElement("i");
      icon.className = cachedLogo.className;
      icon.style.fontSize = "20px";
      icon.style.color = cachedLogo.color;
      icon.style.minWidth = "20px";
      icon.style.textAlign = "center";
      icon.style.filter = cachedLogo.filter;
      return icon;
    }
  }

  const img = document.createElement("img");

  // High-resolution logo sources (prioritized by quality)
  const logoSources = [
    // High-res logo APIs (best quality first)
    `https://logo.clearbit.com/${cleanDomain}?size=128`,
    `https://logo.clearbit.com/${cleanDomain}?size=64`,
    `https://icons.duckduckgo.com/ip3/${cleanDomain}.ico`,
    `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=128`,
    `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=64`,
    `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=32`,
    // Apple touch icons (high quality)
    `https://${cleanDomain}/apple-touch-icon-512x512.png`,
    `https://${cleanDomain}/apple-touch-icon-384x384.png`,
    `https://${cleanDomain}/apple-touch-icon-256x256.png`,
    `https://${cleanDomain}/apple-touch-icon-192x192.png`,
    `https://${cleanDomain}/apple-touch-icon-180x180.png`,
    `https://${cleanDomain}/apple-touch-icon-152x152.png`,
    `https://${cleanDomain}/apple-touch-icon-120x120.png`,
    `https://${cleanDomain}/apple-touch-icon-76x76.png`,
    `https://${cleanDomain}/apple-touch-icon-60x60.png`,
    `https://${cleanDomain}/apple-touch-icon.png`,
    // Android chrome icons
    `https://${cleanDomain}/android-chrome-512x512.png`,
    `https://${cleanDomain}/android-chrome-384x384.png`,
    `https://${cleanDomain}/android-chrome-256x256.png`,
    `https://${cleanDomain}/android-chrome-192x192.png`,
    // Standard favicons
    `https://${cleanDomain}/favicon-32x32.png`,
    `https://${cleanDomain}/favicon-16x16.png`,
    `https://${cleanDomain}/favicon.ico`,
    // Fallback to www subdomain
    `https://www.${cleanDomain}/apple-touch-icon-512x512.png`,
    `https://www.${cleanDomain}/apple-touch-icon-192x192.png`,
    `https://www.${cleanDomain}/apple-touch-icon.png`,
    `https://www.${cleanDomain}/android-chrome-192x192.png`,
    `https://www.${cleanDomain}/favicon-32x32.png`,
    `https://www.${cleanDomain}/favicon.ico`,
  ];

  let currentSourceIndex = 0;
  let bestLogoFound = false;
  let loadingTimeout = null;

  const createFallbackIcon = () => {
    const fallbackIcon = document.createElement("i");
    fallbackIcon.className = "ri-global-fill";
    fallbackIcon.style.fontSize = "20px";
    fallbackIcon.style.color = "rgba(102, 126, 234, 0.8)";
    fallbackIcon.style.minWidth = "20px";
    fallbackIcon.style.textAlign = "center";
    fallbackIcon.style.filter = "drop-shadow(0 0 4px rgba(102, 126, 234, 0.3))";

    // Cache the fallback icon
    logoCache.set(cleanDomain, {
      type: 'icon',
      className: fallbackIcon.className,
      color: fallbackIcon.style.color,
      filter: fallbackIcon.style.filter
    });

    // Replace the img with the fallback icon
    if (img.parentNode) {
      img.parentNode.replaceChild(fallbackIcon, img);
    }
  };

  const isLowQualityLogo = (imageElement) => {
    // Create a canvas to analyze the image
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = 64;
    canvas.height = 64;

    try {
      ctx.drawImage(imageElement, 0, 0, 64, 64);
      const imageData = ctx.getImageData(0, 0, 64, 64);
      const data = imageData.data;

      // Check if the image is too small or low quality
      let coloredPixels = 0;
      let totalPixels = 0;
      let edgePixels = 0;
      let uniqueColors = new Set();

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a > 0) {
          totalPixels++;
          // Check for non-transparent pixels
          if (r > 0 || g > 0 || b > 0) {
            coloredPixels++;
            // Track unique colors for complexity analysis
            const colorKey = `${Math.floor(r/16)}${Math.floor(g/16)}${Math.floor(b/16)}`;
            uniqueColors.add(colorKey);
          }

          // Check if pixel is on the edge (likely a simple border)
          const x = (i / 4) % 64;
          const y = Math.floor((i / 4) / 64);
          if (x === 0 || x === 63 || y === 0 || y === 63) {
            edgePixels++;
          }
        }
      }

      // If too few colored pixels, mostly edge pixels, or too few unique colors, it's likely low quality
      const colorRatio = totalPixels > 0 ? coloredPixels / totalPixels : 0;
      const edgeRatio = totalPixels > 0 ? edgePixels / totalPixels : 0;
      const colorComplexity = uniqueColors.size;

      return colorRatio < 0.1 || edgeRatio > 0.8 || colorComplexity < 3;
    } catch (e) {
      return false;
    }
  };

  const tryNextSource = () => {
    // Clear any existing timeout
    if (loadingTimeout) {
      clearTimeout(loadingTimeout);
    }

    if (currentSourceIndex < logoSources.length) {
      img.src = logoSources[currentSourceIndex];
      currentSourceIndex++;

      // Set a timeout to try next source if this one takes too long
      loadingTimeout = setTimeout(() => {
        if (!bestLogoFound) {
          tryNextSource();
        }
      }, 2000); // 2 second timeout per source
    } else {
      // All sources failed, use fallback globe icon
      createFallbackIcon();
    }
  };

  // Handle successful image load
  img.onload = () => {
    // Clear timeout since we got a response
    if (loadingTimeout) {
      clearTimeout(loadingTimeout);
    }

    // Check if this is a low-quality logo
    if (isLowQualityLogo(img) && !bestLogoFound) {
      // Try next source if we haven't found a good logo yet
      tryNextSource();
    } else {
      // Good logo found, stop trying other sources
      bestLogoFound = true;
      img.style.width = "20px";
      img.style.height = "20px";
      img.style.borderRadius = "4px";
      img.style.objectFit = "contain";

      // Cache the successful logo
      logoCache.set(cleanDomain, {
        type: 'img',
        src: img.src
      });
    }
  };

  // Add error handling for fallback
  img.onerror = tryNextSource;

  // Start with the first source
  tryNextSource();

  // Add cleanup method to the image element
  img.cleanup = () => {
    if (loadingTimeout) {
      clearTimeout(loadingTimeout);
    }
  };

  return img;
}

async function addWorkspace() {
  const name = await showCustomPrompt("New Workspace", "", {
    icon: 'add-circle-line',
    label: 'Workspace Name:',
    placeholder: 'Enter workspace name...'
  });
  if (!name) return;
  const id = Date.now().toString();
  workspaces[id] = {
    name,
    tabs: [],
    resourceCategories: {
      General: [],
    },
    categoryStates: {
      General: false, // false means expanded
    },
    folderId: null, // null means in General (no folder)
  };
  saveData();
  renderWorkspaceList();
}

function closeWorkspaceTabs(id) {
  const ws = workspaces[id];
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (!tab.pinned && ws.tabs.some((t) => t.url === tab.url)) {
        chrome.tabs.remove(tab.id);
      }
    });
  });
}

async function deleteWorkspace(id) {
  const confirmed = await showCustomConfirm(`Delete workspace "${workspaces[id].name}"?`, {
    icon: 'delete-bin-line'
  });
  if (!confirmed) return;
  delete workspaces[id];
  if (currentId === id) {
    currentId = null;
    document.getElementById("workspaceTitle").textContent = "No Workspace";
  }
  saveData();
  renderWorkspaceList();
  renderWorkspaceTabs();
  updateSectionButtons();
}

async function addResourceCategory() {
  if (!currentId) return;

  const categoryName = await showCustomPrompt("New Category", "", {
    icon: 'add-circle-line',
    label: 'Category Name:',
    placeholder: 'Enter category name...'
  });
  if (!categoryName) return;

  const ws = workspaces[currentId];
  if (!ws.resourceCategories) {
    ws.resourceCategories = {};
  }
  if (!ws.categoryStates) {
    ws.categoryStates = {};
  }

  if (ws.resourceCategories[categoryName]) {
    alert("Category already exists!");
    return;
  }

  ws.resourceCategories[categoryName] = [];
  ws.categoryStates[categoryName] = false; // Start expanded
  saveData();
  renderWorkspaceTabs();
}

function toggleCategory(categoryName) {
  if (!currentId) return;

  const ws = workspaces[currentId];
  if (!ws.categoryStates) {
    ws.categoryStates = {};
  }

  ws.categoryStates[categoryName] = !ws.categoryStates[categoryName];
  saveData();
  renderWorkspaceTabs();
}

function closeAllTabs() {
  if (!currentId) return;

  const ws = workspaces[currentId];
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (!tab.pinned && !tab.url.includes("app/index.html")) {
        chrome.tabs.remove(tab.id);
      }
    });
  });
}

function openAllResourcesInCategory(categoryName) {
  if (!currentId) return;

  const ws = workspaces[currentId];
  if (!ws.resourceCategories || !ws.resourceCategories[categoryName]) return;

  const resources = ws.resourceCategories[categoryName];
  if (resources.length === 0) return;

  // Get currently open tabs
  chrome.tabs.query({}, (tabs) => {
    const openUrls = tabs.map((tab) => tab.url);

    // Filter resources that are not already open
    const unopenedResources = resources.filter(
      (resource) => !openUrls.includes(resource.url)
    );

    // Open all unopened resources without focusing them
    unopenedResources.forEach((resource, index) => {
      setTimeout(() => {
        chrome.tabs.create({
          url: resource.url,
          active: false,
        });
      }, index * 100); // Small delay between each tab to avoid overwhelming the browser
    });
  });
}

async function addFolder() {
  const name = await showCustomPrompt("New Folder", "", {
    icon: 'folder-add-line',
    label: 'Folder Name:',
    placeholder: 'Enter folder name...'
  });
  if (!name) return;
  const id = Date.now().toString();
  folders[id] = {
    name,
    collapsed: false,
  };
  saveData();
  renderWorkspaceList();
}

async function deleteFolder(folderId) {
  const confirmed = await showCustomConfirm(
    `Delete folder "${folders[folderId].name}" and move all workspaces to General?`,
    {
      icon: 'delete-bin-line'
    }
  );
  if (!confirmed) return;

  // Move all workspaces in this folder to General
  for (const workspaceId in workspaces) {
    if (workspaces[workspaceId].folderId === folderId) {
      workspaces[workspaceId].folderId = null;
    }
  }

  delete folders[folderId];
  saveData();
  renderWorkspaceList();
}

async function renameFolder(folderId) {
  const newName = await showCustomPrompt("Rename Folder", folders[folderId].name, {
    icon: 'edit-line',
    label: 'Folder Name:',
    placeholder: 'Enter folder name...'
  });
  if (newName) {
    folders[folderId].name = newName;
    saveData();
    renderWorkspaceList();

    // Update the title if current workspace is in this folder
    if (currentId && workspaces[currentId].folderId === folderId) {
      updateWorkspaceTitle(workspaces[currentId]);
    }
  }
}

function toggleFolder(folderId) {
  folders[folderId].collapsed = !folders[folderId].collapsed;
  saveData();
  renderWorkspaceList();
}

// Settings functionality
function loadBackground(backgroundName) {
  const gradientImg = document.querySelector(".gradient");
  if (backgroundName === "custom") {
    // Load custom background from storage
    chrome.storage.local.get("customBackgroundData", (data) => {
      if (data.customBackgroundData) {
        gradientImg.src = data.customBackgroundData;
      }
    });
  } else {
    gradientImg.src = `../assets/${backgroundName}`;
  }
}

function saveBackground(backgroundName) {
  currentBackground = backgroundName;
  chrome.storage.local.set({ currentBackground });
  loadBackground(backgroundName);
}

function showSettings() {
  const modal = document.getElementById("settingsModal");
  modal.classList.add("active");

  // Update active background item
  document.querySelectorAll(".background-item").forEach((item) => {
    item.classList.remove("active");
    if (item.dataset.bg === currentBackground) {
      item.classList.add("active");
    }
  });

  // Add escape key listener to close settings
  const handleEscape = (e) => {
    if (e.key === "Escape") {
      hideSettings();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);

  // Load current slider values
  chrome.storage.local.get(["grainOpacity", "backgroundBlur"], (data) => {
    const grainOpacity = data.grainOpacity || 10;
    const backgroundBlur = data.backgroundBlur || 0;

    const grainSlider = document.getElementById("grainOpacitySlider");
    const blurSlider = document.getElementById("backgroundBlurSlider");

    if (grainSlider) {
      grainSlider.value = grainOpacity;
      grainSlider.nextElementSibling.textContent = `${grainOpacity}%`;
    }

    if (blurSlider) {
      blurSlider.value = backgroundBlur;
      blurSlider.nextElementSibling.textContent = `${backgroundBlur}px`;
    }
  });
}

function hideSettings() {
  const modal = document.getElementById("settingsModal");
  modal.classList.remove("active");
}

function handleBackgroundSelection(backgroundName) {
  if (backgroundName === "custom") {
    document.getElementById("customBackgroundInput").click();
    return;
  }

  saveBackground(backgroundName);
  hideSettings();
}

function handleCustomBackgroundUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target.result;
    chrome.storage.local.set({
      customBackgroundData: dataUrl,
      currentBackground: "custom",
    });
    currentBackground = "custom";
    loadBackground("custom");
    hideSettings();
  };
  reader.readAsDataURL(file);
}

// Keybind handler functions
function handleKeybind(keybindName) {
  switch (keybindName) {
    // Workspace Management
    case "switchWorkspace1":
    case "switchWorkspace2":
    case "switchWorkspace3":
    case "switchWorkspace4":
    case "switchWorkspace5":
    case "switchWorkspace6":
    case "switchWorkspace7":
    case "switchWorkspace8":
    case "switchWorkspace9":
      const workspaceNumber = parseInt(keybindName.slice(-1));
      switchToWorkspaceByNumber(workspaceNumber);
      break;
    case "newWorkspace":
      addWorkspace();
      break;
    case "newFolder":
      addFolder();
      break;
    case "closeCurrentWorkspaceTabs":
      if (currentId) {
        closeWorkspaceTabs(currentId);
      }
      break;
    case "closeAllTabs":
      closeAllTabs();
      break;

    // Tab Operations
    case "openNewTab":
      chrome.tabs.create({ url: "chrome://newtab/", active: true });
      break;
    case "saveCurrentTab":
      saveCurrentActiveTab();
      break;
    case "quickSearch":
      showQuickSearch();
      break;
    case "closeSelectedTab":
      closeSelectedTab();
      break;
    case "openSelectedTab":
      openSelectedTab();
      break;

    // Resource Management
    case "newResourceCategory":
      addResourceCategory();
      break;
    case "openAllResources":
      openAllResourcesInCurrentCategory();
      break;
    case "bookmarkCurrentTab":
      bookmarkCurrentActiveTab();
      break;

    // Interface
    case "openSettings":
      showSettings();
      break;
    case "closeModals":
      hideSettings();
      closeAllPopups();
      break;
    case "showKeybindHelp":
      showKeybindHelp();
      break;
    case "toggleKeybindHelp":
      toggleKeybindHelp();
      break;
  }
}

function switchToWorkspaceByNumber(number) {
  const workspaceIds = Object.keys(workspaces);
  if (workspaceIds.length >= number) {
    const workspaceId = workspaceIds[number - 1];
    loadWorkspace(workspaceId);
  }
}

function saveCurrentActiveTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && !tabs[0].url.includes("app/index.html")) {
      const tab = tabs[0];
      if (currentId) {
        const ws = workspaces[currentId];
        if (!ws.resourceCategories) {
          ws.resourceCategories = { General: [] };
        }
        if (!ws.resourceCategories.General) {
          ws.resourceCategories.General = [];
        }

        // Check if already exists
        const exists = ws.resourceCategories.General.some(
          (r) => r.url === tab.url
        );
        if (!exists) {
          ws.resourceCategories.General.push({
            title: tab.title || tab.url,
            url: tab.url,
          });
          saveData();
          renderWorkspaceTabs();
        }
      }
    }
  });
}

function showQuickSearch() {
  // Create a quick search overlay
  const searchOverlay = document.createElement("div");
  searchOverlay.className = "quick-search-overlay";
  searchOverlay.innerHTML = `
    <div class="quick-search-container">
      <div class="quick-search-header">
        <i class="ri-search-line"></i>
        <input type="text" placeholder="Search tabs and resources..." class="quick-search-input" autofocus>
      </div>
      <div class="search-tabs">
        <button class="search-tab active" data-tab="recent">
          <i class="ri-time-line"></i>
          Recent
        </button>
        <button class="search-tab" data-tab="favorites">
          <i class="ri-heart-fill"></i>
          Favorites
        </button>
        <button class="search-tab" data-tab="workspaces">
          <i class="ri-window-2-fill"></i>
          Workspaces
        </button>
      </div>
      <div class="quick-search-results"></div>
    </div>
  `;

  document.body.appendChild(searchOverlay);

  const input = searchOverlay.querySelector(".quick-search-input");
  const results = searchOverlay.querySelector(".quick-search-results");
  const searchTabs = searchOverlay.querySelectorAll(".search-tab");

  let currentTab = "recent";

  // Focus the input immediately
  setTimeout(() => {
    input.focus();
  }, 0);

  // Tab navigation handlers
  searchTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      // Update active tab
      searchTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentTab = tab.dataset.tab;

      // Update results based on current tab
      updateSearchResults();
    });
  });

  // Function to update search results based on current tab
  const updateSearchResults = () => {
    if (input.value.trim().length > 0) {
      // If there's a search query, show search results
      return;
    }

    // Show content based on selected tab
    results.innerHTML = "";
    selectedIndex = -1;

    switch (currentTab) {
      case "favorites":
        showFavoritesOnly(results, searchResults);
        break;
      case "recent":
        showRecentTabsOnly(results, searchResults);
        break;
      case "workspaces":
        showRecentWorkspacesOnly(results, searchResults);
        break;
    }

    // Re-add event handlers after updating results
    setTimeout(addWorkspacePinHandlers, 0);
  };

  input.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase();
    results.innerHTML = "";
    selectedIndex = -1; // Reset selection

    if (query.length < 1) {
      // Show content based on current tab when no query
      updateSearchResults();
      return;
    }

    // Search across all workspaces and resources
    let hasResults = false;
    const recentUrls = recentTabs.map((tab) => tab.url);
    const foundTabs = new Map(); // Use Map to deduplicate by URL
    const foundWorkspaces = new Map(); // Use Map to store workspace results

    // First, search for workspace names themselves
    Object.keys(workspaces).forEach((workspaceId) => {
      const ws = workspaces[workspaceId];
      const workspaceName = getWorkspaceName(workspaceId);

      // Check if workspace name matches query (includes for partial match)
      const lowerWorkspaceName = workspaceName.toLowerCase();
      if (lowerWorkspaceName.includes(query) ||
          lowerWorkspaceName.startsWith(query) ||
          lowerWorkspaceName.endsWith(query)) {
        foundWorkspaces.set(workspaceId, {
          workspaceId,
          workspaceName,
          isCurrent: workspaceId === currentId,
        });
      }
    });

    // Search all workspaces
    Object.keys(workspaces).forEach((workspaceId) => {
      const ws = workspaces[workspaceId];
      const workspaceName = getWorkspaceName(workspaceId);

      // Search tabs in this workspace
      if (ws.tabs) {
        ws.tabs.forEach((tab) => {
          const lowerTitle = tab.title.toLowerCase();
          const lowerUrl = tab.url.toLowerCase();
          const hostname = tab.url.startsWith("http") ? new URL(tab.url).hostname.toLowerCase() : "";

          if (
            lowerTitle.includes(query) ||
            lowerTitle.startsWith(query) ||
            lowerTitle.endsWith(query) ||
            lowerUrl.includes(query) ||
            (hostname && (hostname.includes(query) || hostname.startsWith(query) || hostname.endsWith(query)))
          ) {
            const isRecent = recentUrls.includes(tab.url);
            const typeLabel = isRecent ? "Recent Tab" : "Tab";

            // Check if we already have this URL
            if (!foundTabs.has(tab.url)) {
              foundTabs.set(tab.url, {
                tab,
                workspaceId,
                workspaceName,
                typeLabel,
                isRecent,
                isResource: false,
              });
            } else {
              // If we already have this URL, check if this one is more recent
              const existing = foundTabs.get(tab.url);
              const existingRecent = recentTabs.find(
                (rt) => rt.url === tab.url
              );
              const currentRecent = recentTabs.find((rt) => rt.url === tab.url);

              // If current is recent and existing is not, or if current is more recent
              if (
                (isRecent && !existing.isRecent) ||
                (isRecent &&
                  existing.isRecent &&
                  currentRecent &&
                  existingRecent &&
                  currentRecent.timestamp > existingRecent.timestamp)
              ) {
                foundTabs.set(tab.url, {
                  tab,
                  workspaceId,
                  workspaceName,
                  typeLabel,
                  isRecent,
                  isResource: false,
                });
              }
            }
          }
        });
      }

      // Search resources in this workspace
      if (ws.resourceCategories) {
        Object.keys(ws.resourceCategories).forEach((category) => {
          ws.resourceCategories[category].forEach((resource) => {
            if (
              resource.title.toLowerCase().includes(query) ||
              resource.url.toLowerCase().includes(query) ||
              (resource.url.startsWith("http") &&
                new URL(resource.url).hostname.toLowerCase().includes(query))
            ) {
              const isRecent = recentUrls.includes(resource.url);
              const typeLabel = isRecent ? "Recent Tab" : category;

              // Check if we already have this URL
              if (!foundTabs.has(resource.url)) {
                foundTabs.set(resource.url, {
                  tab: resource,
                  workspaceId,
                  workspaceName,
                  typeLabel,
                  isRecent,
                  isResource: true,
                });
              } else {
                // If we already have this URL, check if this one is more recent
                const existing = foundTabs.get(resource.url);
                const existingRecent = recentTabs.find(
                  (rt) => rt.url === resource.url
                );
                const currentRecent = recentTabs.find(
                  (rt) => rt.url === resource.url
                );

                // If current is recent and existing is not, or if current is more recent
                if (
                  (isRecent && !existing.isRecent) ||
                  (isRecent &&
                    existing.isRecent &&
                    currentRecent &&
                    existingRecent &&
                    currentRecent.timestamp > existingRecent.timestamp)
                ) {
                  foundTabs.set(resource.url, {
                    tab: resource,
                    workspaceId,
                    workspaceName,
                    typeLabel,
                    isRecent,
                    isResource: true,
                  });
                }
              }
            }
          });
        });
      }
    });

    // Display workspace results first
    foundWorkspaces.forEach((workspace) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item workspace-result";

      const pins = [];
      if (workspace.isCurrent) {
        pins.push(
          '<span class="pin current-workspace-pin"><i class="ri-check-fill"></i>Current</span>'
        );
      }

      const pinsHtml = pins.join("");

      resultItem.innerHTML = `
        <i class="ri-window-2-fill"></i>
        <span class="result-title">${workspace.workspaceName}</span>
        <div class="result-pins">${pinsHtml}</div>
      `;

      resultItem.onclick = () => {
        if (workspace.workspaceId !== currentId) {
          loadWorkspace(workspace.workspaceId);
        }
        searchOverlay.remove();
      };
      results.appendChild(resultItem);
      hasResults = true;
    });

    // Display deduplicated results
    foundTabs.forEach((item) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item";
      const icon = item.isResource ? "ri-bookmark-line" : "ri-global-line";

      // Create pins with icons
      const pins = [];

      // Always show workspace pin
      const isCurrentWorkspace = item.workspaceId === currentId;
      const workspacePinClass = isCurrentWorkspace
        ? "pin workspace-pin current"
        : "pin workspace-pin clickable";
      pins.push(
        `<span class="${workspacePinClass}" data-workspace-id="${item.workspaceId}"><i class="ri-window-2-line"></i>${item.workspaceName}</span>`
      );

      // Show recent pin only if it's in recent tabs
      if (item.isRecent) {
        pins.push(
          `<span class="pin recent-pin"><i class="ri-time-line"></i>Recent</span>`
        );
      }

      const pinsHtml = pins.join("");

      resultItem.innerHTML = `<i class="${icon}"></i> <span class="result-title">${item.tab.title}</span><div class="result-pins">${pinsHtml}</div>`;
      resultItem.onclick = () => {
        if (item.isResource) {
          openResourceTab(item.tab.url);
        } else {
          openOrActivateTab(item.tab.url);
        }
        searchOverlay.remove();
      };
      results.appendChild(resultItem);
      hasResults = true;
    });

    if (!hasResults) {
      const noResults = document.createElement("div");
      noResults.className = "no-results";
      noResults.innerHTML = '<i class="ri-search-line"></i> No results found';
      results.appendChild(noResults);
    }

    // Add workspace pin handlers for search results
    setTimeout(addWorkspacePinHandlers, 0);

    // Update search results array for keyboard navigation
    updateSearchResultsArray();
  });

  // Keyboard navigation state
  let selectedIndex = -1;
  let searchResults = [];

  const updateSelectedResult = () => {
    // Remove previous selection
    results.querySelectorAll(".search-result-item").forEach((item, index) => {
      item.classList.remove("selected");
      if (index === selectedIndex) {
        item.classList.add("selected");
        item.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  };

  const selectResult = (index) => {
    if (index >= 0 && index < searchResults.length) {
      selectedIndex = index;
      updateSelectedResult();
    }
  };

  const navigateResults = (direction) => {
    // Update search results array before navigation
    searchResults = Array.from(results.querySelectorAll(".search-result-item"));

    if (searchResults.length === 0) return;

    if (direction === "up") {
      selectedIndex =
        selectedIndex <= 0 ? searchResults.length - 1 : selectedIndex - 1;
    } else if (direction === "down") {
      selectedIndex =
        selectedIndex >= searchResults.length - 1 ? 0 : selectedIndex + 1;
    }

    updateSelectedResult();
  };

  const activateSelectedResult = () => {
    // Update search results array before activation
    searchResults = Array.from(results.querySelectorAll(".search-result-item"));

    if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
      const selectedResult = searchResults[selectedIndex];
      if (selectedResult) {
        selectedResult.click();
      }
    }
  };

  // Update search results array when results change
  const updateSearchResultsArray = () => {
    searchResults = Array.from(results.querySelectorAll(".search-result-item"));
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      searchOverlay.remove();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
        activateSelectedResult();
      } else {
        // Fallback to first result if no selection
        const firstResult = results.querySelector(".search-result-item");
        if (firstResult) {
          firstResult.click();
        }
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      navigateResults("down");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      navigateResults("up");
    } else if (e.key === "Tab") {
      e.preventDefault();
      // Navigate between tabs
      const currentIndex = Array.from(searchTabs).findIndex((tab) =>
        tab.classList.contains("active")
      );
      let newIndex;

      if (e.shiftKey) {
        // Shift + Tab: go to previous tab
        newIndex = currentIndex > 0 ? currentIndex - 1 : searchTabs.length - 1;
      } else {
        // Tab: go to next tab
        newIndex = currentIndex < searchTabs.length - 1 ? currentIndex + 1 : 0;
      }

      // Update active tab
      searchTabs.forEach((t) => t.classList.remove("active"));
      searchTabs[newIndex].classList.add("active");
      currentTab = searchTabs[newIndex].dataset.tab;

      // Update results
      updateSearchResults();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      // Navigate to previous tab with left arrow
      const currentIndex = Array.from(searchTabs).findIndex((tab) =>
        tab.classList.contains("active")
      );
      const newIndex =
        currentIndex > 0 ? currentIndex - 1 : searchTabs.length - 1;

      // Update active tab
      searchTabs.forEach((t) => t.classList.remove("active"));
      searchTabs[newIndex].classList.add("active");
      currentTab = searchTabs[newIndex].dataset.tab;

      // Update results
      updateSearchResults();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      // Navigate to next tab with right arrow
      const currentIndex = Array.from(searchTabs).findIndex((tab) =>
        tab.classList.contains("active")
      );
      const newIndex =
        currentIndex < searchTabs.length - 1 ? currentIndex + 1 : 0;

      // Update active tab
      searchTabs.forEach((t) => t.classList.remove("active"));
      searchTabs[newIndex].classList.add("active");
      currentTab = searchTabs[newIndex].dataset.tab;

      // Update results
      updateSearchResults();
    }
  });

  // Close on backdrop click
  searchOverlay.onclick = (e) => {
    if (e.target === searchOverlay) {
      searchOverlay.remove();
    }
  };

  // Show initial content based on current tab
  updateSearchResults();

  // Add click handlers for workspace pins and favorite pins
  const addWorkspacePinHandlers = () => {
    const clickablePins = searchOverlay.querySelectorAll(
      ".pin.workspace-pin.clickable"
    );
    clickablePins.forEach((pin) => {
      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        const workspaceId = pin.dataset.workspaceId;
        if (workspaceId && workspaceId !== currentId) {
          loadWorkspace(workspaceId);
          searchOverlay.remove();
        }
      });
    });

    // Add handlers for favorite pins (remove from favorites)
    const favoritePins = searchOverlay.querySelectorAll(
      ".pin.favorite-pin.clickable"
    );
    favoritePins.forEach((pin) => {
      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        const tabUrl = pin.dataset.url;
        if (tabUrl) {
          toggleTabFavorite(tabUrl);
          // Re-render the current tab content
          updateSearchResults();
        }
      });
    });
  };

  // Add handlers after initial render
  setTimeout(addWorkspacePinHandlers, 0);

  // Update search results array for keyboard navigation
  if (typeof updateSearchResultsArray === "function") {
    updateSearchResultsArray();
  }
}

function showRecentItems(results) {
  results.innerHTML = "";
  selectedIndex = -1; // Reset selection

  let hasItems = false;

  // Show Favorites section
  if (favoriteTabs.length > 0) {
    const favoritesHeader = document.createElement("div");
    favoritesHeader.className = "search-section-header";
    favoritesHeader.innerHTML = '<i class="ri-heart-fill"></i> Favorites';
    results.appendChild(favoritesHeader);

    favoriteTabs.forEach((tab) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item favorite-item";
      const workspaceName = getWorkspaceName(tab.workspaceId);

      // Create pins with icons
      const pins = [];
      const isCurrentWorkspace = tab.workspaceId === currentId;
      const workspacePinClass = isCurrentWorkspace
        ? "pin workspace-pin current"
        : "pin workspace-pin clickable";
      pins.push(
        `<span class="${workspacePinClass}" data-workspace-id="${tab.workspaceId}"><i class="ri-window-2-line"></i>${workspaceName}</span>`
      );
      pins.push(
        `<span class="pin favorite-pin clickable" data-url="${tab.url}"><i class="ri-heart-fill"></i>Liked</span>`
      );

      const pinsHtml = pins.join("");

      resultItem.innerHTML = `<i class="ri-global-line"></i> <span class="result-title">${tab.title}</span><div class="result-pins">${pinsHtml}</div>`;
      resultItem.onclick = (e) => {
        if (e.target.closest('.favorite-pin')) return;
        openOrActivateTab(tab.url);
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
      hasItems = true;
    });
  }

  // Show Recent Tabs section
  if (recentTabs.length > 0) {
    const recentHeader = document.createElement("div");
    recentHeader.className = "search-section-header";
    recentHeader.innerHTML = '<i class="ri-time-line"></i> Recent Tabs';
    results.appendChild(recentHeader);

    recentTabs.forEach((tab) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item recent-item";
      const workspaceName = getWorkspaceName(tab.workspaceId);

      // Create pins with icons
      const pins = [];
      const isCurrentWorkspace = tab.workspaceId === currentId;
      const workspacePinClass = isCurrentWorkspace
        ? "pin workspace-pin current"
        : "pin workspace-pin clickable";
      pins.push(
        `<span class="${workspacePinClass}" data-workspace-id="${tab.workspaceId}"><i class="ri-window-2-line"></i>${workspaceName}</span>`
      );
      pins.push(
        `<span class="pin recent-pin"><i class="ri-time-line"></i>Recent</span>`
      );

      const pinsHtml = pins.join("");

      resultItem.innerHTML = `<i class="ri-global-line"></i> <span class="result-title">${tab.title}</span><div class="result-pins">${pinsHtml}</div>`;
      resultItem.onclick = () => {
        openOrActivateTab(tab.url);
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
      hasItems = true;
    });
  }

  // Show Recent Workspaces section
  const recentWorkspaces = getRecentWorkspaces();
  if (recentWorkspaces.length > 0) {
    const workspacesHeader = document.createElement("div");
    workspacesHeader.className = "search-section-header";
    workspacesHeader.innerHTML =
      '<i class="ri-window-2-fill"></i> Recent Workspaces';
    results.appendChild(workspacesHeader);

    recentWorkspaces.forEach((workspace) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item workspace-result";

      const pins = [];
      if (workspace.id === currentId) {
        pins.push(
          '<span class="pin current-workspace-pin"><i class="ri-check-fill"></i>Current</span>'
        );
      }

      const pinsHtml = pins.join("");

      resultItem.innerHTML = `
        <i class="ri-window-2-fill"></i>
        <span class="result-title">${workspace.name}</span>
        <div class="result-pins">${pinsHtml}</div>
      `;

      resultItem.onclick = () => {
        if (workspace.id !== currentId) {
          loadWorkspace(workspace.id);
        }
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
      hasItems = true;
    });
  }

  if (!hasItems) {
    const noItems = document.createElement("div");
    noItems.className = "no-results";
    noItems.innerHTML = '<i class="ri-inbox-line"></i> No items available';
    results.appendChild(noItems);
  }
}

// Individual tab content functions
function showFavoritesOnly(results, searchResults) {
  results.innerHTML = "";
  selectedIndex = -1;

  if (favoriteTabs.length > 0) {
    favoriteTabs.forEach((tab) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item favorite-item";
      const workspaceName = getWorkspaceName(tab.workspaceId);

      const pins = [];
      const isCurrentWorkspace = tab.workspaceId === currentId;
      const workspacePinClass = isCurrentWorkspace
        ? "pin workspace-pin current"
        : "pin workspace-pin clickable";
      pins.push(
        `<span class="${workspacePinClass}" data-workspace-id="${tab.workspaceId}"><i class="ri-window-2-line"></i>${workspaceName}</span>`
      );
      pins.push(
        `<span class="pin favorite-pin clickable" data-url="${tab.url}"><i class="ri-heart-fill"></i>Liked</span>`
      );

      const pinsHtml = pins.join("");

      // Create favicon element
      const iconContainer = document.createElement("div");
      iconContainer.style.display = "flex";
      iconContainer.style.alignItems = "center";
      iconContainer.style.minWidth = "16px";
      iconContainer.style.marginRight = "12px";
      iconContainer.appendChild(createFavicon(tab.url));

      const titleSpan = document.createElement("span");
      titleSpan.className = "result-title";
      titleSpan.textContent = tab.title;

      const pinsDiv = document.createElement("div");
      pinsDiv.className = "result-pins";
      pinsDiv.innerHTML = pinsHtml;

      resultItem.appendChild(iconContainer);
      resultItem.appendChild(titleSpan);
      resultItem.appendChild(pinsDiv);

      resultItem.onclick = () => {
        openOrActivateTab(tab.url);
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
    });
  } else {
    const noItems = document.createElement("div");
    noItems.className = "no-results";
    noItems.innerHTML = '<i class="ri-heart-line"></i> No favorites yet';
    results.appendChild(noItems);
  }
}

function showRecentTabsOnly(results, searchResults) {
  results.innerHTML = "";
  selectedIndex = -1;

  if (recentTabs.length > 0) {
    recentTabs.forEach((tab) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item recent-item";
      const workspaceName = getWorkspaceName(tab.workspaceId);

      const pins = [];
      const isCurrentWorkspace = tab.workspaceId === currentId;
      const workspacePinClass = isCurrentWorkspace
        ? "pin workspace-pin current"
        : "pin workspace-pin clickable";
      pins.push(
        `<span class="${workspacePinClass}" data-workspace-id="${tab.workspaceId}"><i class="ri-window-2-line"></i>${workspaceName}</span>`
      );
      pins.push(
        `<span class="pin recent-pin"><i class="ri-time-line"></i>Recent</span>`
      );

      const pinsHtml = pins.join("");
      // Build structure with favicon and truncating title
      const iconContainer = document.createElement("div");
      iconContainer.style.display = "flex";
      iconContainer.style.alignItems = "center";
      iconContainer.style.minWidth = "16px";
      iconContainer.style.marginRight = "12px";
      iconContainer.appendChild(createFavicon(tab.url));

      const titleSpan = document.createElement("span");
      titleSpan.className = "result-title";
      titleSpan.textContent = tab.title;

      const pinsDiv = document.createElement("div");
      pinsDiv.className = "result-pins";
      pinsDiv.innerHTML = pinsHtml;

      resultItem.appendChild(iconContainer);
      resultItem.appendChild(titleSpan);
      resultItem.appendChild(pinsDiv);

      resultItem.onclick = (e) => {
        openOrActivateTab(tab.url);
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
    });
  } else {
    const noItems = document.createElement("div");
    noItems.className = "no-results";
    noItems.innerHTML = '<i class="ri-time-line"></i> No recent tabs';
    results.appendChild(noItems);
  }
}

function showRecentWorkspacesOnly(results, searchResults) {
  results.innerHTML = "";
  selectedIndex = -1;

  const recentWorkspaces = getRecentWorkspaces();
  if (recentWorkspaces.length > 0) {
    recentWorkspaces.forEach((workspace) => {
      const resultItem = document.createElement("div");
      resultItem.className = "search-result-item workspace-result";

      const pins = [];
      if (workspace.id === currentId) {
        pins.push(
          '<span class="pin current-workspace-pin"><i class="ri-check-fill"></i>Current</span>'
        );
      }

      const pinsHtml = pins.join("");
      resultItem.innerHTML = `
        <i class="ri-window-2-fill"></i>
        <span class="result-title">${workspace.name}</span>
        <div class="result-pins">${pinsHtml}</div>
      `;

      resultItem.onclick = () => {
        if (workspace.id !== currentId) {
          loadWorkspace(workspace.id);
        }
        document.querySelector(".quick-search-overlay").remove();
      };
      results.appendChild(resultItem);
      searchResults.push(resultItem);
    });
  } else {
    const noItems = document.createElement("div");
    noItems.className = "no-results";
    noItems.innerHTML = '<i class="ri-window-2-line"></i> No other workspaces';
    results.appendChild(noItems);
  }
}

function closeSelectedTab() {
  if (selectedTabIndex >= 0 && currentId) {
    const ws = workspaces[currentId];
    if (ws.tabs && ws.tabs[selectedTabIndex]) {
      const tab = ws.tabs[selectedTabIndex];
      closeTabByUrl(tab.url);
      ws.tabs.splice(selectedTabIndex, 1);
      saveData();
      renderWorkspaceTabs();
      selectedTabIndex = -1;
    }
  }
}

function openSelectedTab() {
  if (selectedTabIndex >= 0 && currentId) {
    const ws = workspaces[currentId];
    if (ws.tabs && ws.tabs[selectedTabIndex]) {
      const tab = ws.tabs[selectedTabIndex];
      openOrActivateTab(tab.url);
    }
  }
}

function openAllResourcesInCurrentCategory() {
  // This would open all resources in the first available category
  // For now, we'll open all resources in the General category
  if (currentId) {
    const ws = workspaces[currentId];
    if (ws.resourceCategories && ws.resourceCategories.General) {
      openAllResourcesInCategory("General");
    }
  }
}

function bookmarkCurrentActiveTab() {
  saveCurrentActiveTab();
}

function closeAllPopups() {
  const popups = document.querySelectorAll(".category-popup");
  popups.forEach((popup) => popup.remove());
}

function showKeybindHelp() {
  showSettings();
  // Scroll to keybinds section
  setTimeout(() => {
    const keybindsSection = document.querySelector(".keybind-category");
    if (keybindsSection) {
      keybindsSection.scrollIntoView({ behavior: "smooth" });
    }
  }, 100);
}

function toggleKeybindHelp() {
  showKeybindHelp();
}

// Background control functions
function handleGrainOpacityChange(event) {
  const value = event.target.value;
  const valueDisplay = event.target.nextElementSibling;
  valueDisplay.textContent = `${value}%`;

  // Apply grain opacity
  const grainElement = document.querySelector(".noise");
  if (grainElement) {
    grainElement.style.opacity = value / 100;
  }

  // Save to storage
  chrome.storage.local.set({ grainOpacity: value });
}

function handleBackgroundBlurChange(event) {
  const value = event.target.value;
  const valueDisplay = event.target.nextElementSibling;
  valueDisplay.textContent = `${value}px`;

  // Apply background blur
  const gradientElement = document.querySelector(".gradient");
  if (gradientElement) {
    gradientElement.style.filter = `brightness(0.5) blur(${value}px)`;
  }

  // Save to storage
  chrome.storage.local.set({ backgroundBlur: value });
}

// Drag and Drop Functions
function initializeDragAndDrop() {
  // Add event listeners for drag start on tab and resource elements
  document.addEventListener("mousedown", handleDragStart);
  document.addEventListener("mousemove", handleDragMove);
  document.addEventListener("mouseup", handleDragEnd);
  document.addEventListener("dragstart", (e) => e.preventDefault()); // Prevent default drag behavior
}

function handleDragStart(e) {
  // Check if clicking on a draggable element
  const tabElement = e.target.closest("#tabList li");
  const resourceElement = e.target.closest(".category-resources li");
  const workspaceElement = e.target.closest("#workspaceList li[data-workspace-id]");

  if (!tabElement && !resourceElement && !workspaceElement) return;
  if (e.target.closest("button")) return; // Don't start drag on buttons

  const element = tabElement || resourceElement || workspaceElement;
  let dragType;
  if (tabElement) dragType = "tab";
  else if (resourceElement) dragType = "resource";
  else if (workspaceElement) dragType = "workspace";

  // Mark as drag candidate and record starting position/data
  dragState.isDragCandidate = true;
  dragState.startX = e.clientX;
  dragState.startY = e.clientY;
  dragState.candidateElement = element;
  dragState.candidateType = dragType;

  if (dragType === "tab") {
    const index = Array.from(element.parentNode.children).indexOf(element);
    dragState.candidateSourceIndex = index;
    dragState.candidateData = workspaces[currentId]?.tabs?.[index] || null;
    dragState.candidateSourceCategory = null;
  } else if (dragType === "resource") {
    const categoryElement = element.closest(".resource-category");
    const categoryName = categoryElement?.querySelector("h4")?.textContent;
    const resourceIndex = Array.from(element.parentNode.children).indexOf(
      element
    );
    dragState.candidateSourceCategory = categoryName || null;
    dragState.candidateSourceIndex = resourceIndex;
    dragState.candidateData =
      workspaces[currentId]?.resourceCategories?.[categoryName]?.[
        resourceIndex
      ] || null;
  } else if (dragType === "workspace") {
    const workspaceId = element.getAttribute("data-workspace-id");
    const workspace = workspaces[workspaceId];
    dragState.candidateWorkspaceId = workspaceId;
    dragState.candidateFolderId = workspace?.folderId || null;
    dragState.candidateData = workspace || null;
  }
}

function startDrag(e, element, isTab) {
  if (dragState.isDragging) return;

  dragState.isDragging = true;
  dragState.isDragCandidate = false; // clear candidate
  dragState.draggedElement = element || dragState.candidateElement;
  dragState.dragType = dragState.candidateType || (isTab ? "tab" : "resource");

  // Reset mouse offset since we're positioning at cursor
  dragState.mouseOffset = { x: 0, y: 0 };

  // Store dragged data
  if (dragState.dragType === "tab") {
    if (element) {
      const index = Array.from(element.parentNode.children).indexOf(element);
      dragState.sourceIndex = index;
      dragState.draggedData = workspaces[currentId]?.tabs?.[index];
    } else {
      dragState.sourceIndex = dragState.candidateSourceIndex;
      dragState.draggedData = dragState.candidateData;
    }
  } else if (dragState.dragType === "resource") {
    if (element) {
      const categoryElement = element.closest(".resource-category");
      const categoryName = categoryElement?.querySelector("h4")?.textContent;
      const resourceIndex = Array.from(element.parentNode.children).indexOf(
        element
      );
      dragState.sourceCategory = categoryName;
      dragState.sourceIndex = resourceIndex;
      dragState.draggedData =
        workspaces[currentId]?.resourceCategories?.[categoryName]?.[
          resourceIndex
        ];
    } else {
      dragState.sourceCategory = dragState.candidateSourceCategory;
      dragState.sourceIndex = dragState.candidateSourceIndex;
      dragState.draggedData = dragState.candidateData;
    }
  } else if (dragState.dragType === "workspace") {
    dragState.sourceWorkspaceId = dragState.candidateWorkspaceId;
    dragState.sourceFolderId = dragState.candidateFolderId;
    dragState.draggedData = dragState.candidateData;
  }

  // Add dragging class to original element (stays in place with visual modification)
  element.classList.add("dragging");

  // Disable text selection during drag
  document.body.classList.add("dragging-active");

  // Add visual feedback to drop zones (only for tabs and resources, not workspaces)
  if (dragState.dragType !== "workspace") {
    addDropZoneFeedback();
  }

  // Make element follow cursor
  updateDraggedElementPosition(e);
}

function handleDragMove(e) {
  // If we have a drag candidate and movement exceeds threshold, start drag
  if (dragState.isDragCandidate && !dragState.isDragging) {
    const dx = Math.abs(e.clientX - dragState.startX);
    const dy = Math.abs(e.clientY - dragState.startY);
    const threshold = 3; // pixels movement to start drag
    if (dx >= threshold || dy >= threshold) {
      // Promote candidate to active drag
      startDrag(e, dragState.candidateElement, dragState.candidateType === "tab");
    } else {
      return; // Do nothing until threshold exceeded
    }
  }

  if (!dragState.isDragging) return;

  updateDraggedElementPosition(e);
  if (dragState.dragType === "workspace") {
    updateWorkspaceDropZones(e);
  } else {
    updateDropZones(e);
  }
}

function updateDraggedElementPosition(e) {
  if (!dragState.draggedElement) return;

  // Create floating copy if it doesn't exist
  if (!dragState.floatingCopy) {
    if (dragState.dragType === "workspace") {
      dragState.floatingCopy = createWorkspaceFloatingElement();
    } else {
      dragState.floatingCopy = createSimplifiedFloatingTab();
    }
    // Add appropriate class for drag styling
    if (dragState.dragType === "workspace") {
      dragState.floatingCopy.classList.add("floating-workspace-drag-copy");
    } else {
      dragState.floatingCopy.classList.add("floating-drag-copy");
    }

    document.body.appendChild(dragState.floatingCopy);

    // Position the floating copy at the cursor position (top-left corner)
    dragState.floatingCopy.style.position = "fixed";
    dragState.floatingCopy.style.left = `${e.clientX}px`;
    dragState.floatingCopy.style.top = `${e.clientY}px`;
    dragState.floatingCopy.style.zIndex = "10000";
    dragState.floatingCopy.style.pointerEvents = "none";
  } else {
    // Update position to follow cursor (top-left corner at cursor)
    dragState.floatingCopy.style.left = `${e.clientX}px`;
    dragState.floatingCopy.style.top = `${e.clientY}px`;
  }
}

function createWorkspaceFloatingElement() {
  const workspace = dragState.draggedData;
  const container = document.createElement("div");
  container.className = "floating-workspace-copy";

  const iconClass = dragState.sourceWorkspaceId === currentId ? "ri-window-2-fill" : "ri-window-2-line";
  container.innerHTML = `<i class="${iconClass}"></i> <span>${workspace.name}</span>`;

  return container;
}

function createSimplifiedFloatingTab() {
  const tab = dragState.draggedData;
  const container = document.createElement("div");
  container.className = "floating-tab-simplified";

  // Create logo element
  const logo = document.createElement("div");
  logo.className = "floating-tab-logo";

  // Use the improved logo system for floating tabs too
  const logoElement = createFavicon(tab.url);
  logo.appendChild(logoElement);

  // Create domain element
  const domain = document.createElement("div");
  domain.className = "floating-tab-domain";
  domain.textContent = new URL(tab.url).hostname;

  container.appendChild(logo);
  container.appendChild(domain);

  return container;
}

function updateDropZones(e) {
  // Only remove hover highlights, keep base zone styling
  document
    .querySelectorAll(".drop-zone-hover, .drop-zone-invalid")
    .forEach((el) => {
      el.classList.remove("drop-zone-hover", "drop-zone-invalid");
    });

  const tabList = document.getElementById("tabList");
  const resourceCategories = document.querySelectorAll(".resource-category");
  const deleteZone = document.getElementById("deleteZone");

  let currentDropZone = null;

  // Check tab list first
  if (tabList) {
    const rect = tabList.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    ) {
      currentDropZone = { element: tabList, type: "tabList" };
    }
  }

  // Check resource categories
  if (!currentDropZone) {
    for (const category of resourceCategories) {
      const rect = category.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        currentDropZone = { element: category, type: "category" };
        break;
      }
    }
  }

  // Check delete zone
  if (!currentDropZone && deleteZone) {
    const rect = deleteZone.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    ) {
      currentDropZone = { element: deleteZone, type: "delete" };
    }
  }

  // Apply appropriate highlight to current drop zone
  if (currentDropZone) {
    highlightDropZone(currentDropZone);
  }
}

function handleDragEnd(e) {
  // If we never started dragging and this was a simple click, open/focus
  if (!dragState.isDragging && dragState.isDragCandidate) {
    const isTab = dragState.candidateType === "tab";
    const isWorkspace = dragState.candidateType === "workspace";
    const data = dragState.candidateData;
    // Clear candidate state before action
    dragState.isDragCandidate = false;
    dragState.candidateElement = null;

    if (isWorkspace) {
      // Click on workspace - load it
      const workspaceId = dragState.candidateWorkspaceId;
      if (workspaceId) {
        loadWorkspace(workspaceId);
      }
    } else if (data && data.url) {
      if (isTab) {
        openOrActivateTab(data.url);
      } else {
        // Resource simple click opens as tab (focuses if already open)
        openResourceTab(data.url);
      }
    }
    return;
  }

  if (!dragState.isDragging) {
    // Nothing to do
    dragState.isDragCandidate = false;
    dragState.candidateElement = null;
    return;
  }

  let success = false;

  if (dragState.dragType === "workspace") {
    const dropTarget = getWorkspaceDropTarget(e);
    success = performWorkspaceDrop(dropTarget);
    cleanupWorkspaceDrag();
    if (success) {
      saveData();
      renderWorkspaceList();
      renderWorkspaceTabs();
    }
  } else {
    const dropTarget = getDropTarget(e);
    success = performDrop(dropTarget);
    cleanupDrag();
    if (success) {
      saveData();
      renderWorkspaceTabs();
    }
  }
}

function getDropTarget(e) {
  const elementBelow = document.elementFromPoint(e.clientX, e.clientY);

  // Check if dropping on tab list
  const tabList = elementBelow?.closest("#tabList");
  if (tabList && isValidDropZone("tabList")) {
    return { type: "tabList", element: tabList };
  }

  // Check if dropping on resource category
  const category = elementBelow?.closest(".resource-category");
  if (category && isValidDropZone("category")) {
    const categoryName = category.querySelector("h4")?.textContent;
    return { type: "category", category: categoryName, element: category };
  }

  // Check if dropping on delete zone
  const deleteZone = elementBelow?.closest("#deleteZone");
  if (deleteZone) {
    return { type: "delete", element: deleteZone };
  }

  return null;
}

function performDrop(dropTarget) {
  if (!dropTarget || !dragState.draggedData) return false;

  const ws = workspaces[currentId];
  if (!ws) return false;

  if (dropTarget.type === "delete") {
    return deleteDraggedItem();
  } else if (dragState.dragType === "tab" && dropTarget.type === "tabList") {
    return false; // Can't drop tab on tab list (already there)
  } else if (
    dragState.dragType === "resource" &&
    dropTarget.type === "tabList"
  ) {
    return openResourceAsTab(); // Open resource as new tab
  } else if (dragState.dragType === "tab" && dropTarget.type === "category") {
    return moveTabToResource(dropTarget.category);
  } else if (
    dragState.dragType === "resource" &&
    dropTarget.type === "category"
  ) {
    return moveResourceToCategory(dropTarget.category);
  }

  return false;
}

function deleteDraggedItem() {
  const ws = workspaces[currentId];
  if (!ws) return false;

  if (dragState.dragType === "tab") {
    // Close the tab
    const tab = dragState.draggedData;
    closeTabByUrl(tab.url);
    ws.tabs.splice(dragState.sourceIndex, 1);
    return true;
  } else if (dragState.dragType === "resource") {
    // Remove from resource category
    ws.resourceCategories[dragState.sourceCategory].splice(
      dragState.sourceIndex,
      1
    );
    return true;
  }

  return false;
}

function moveResourceToCategory(targetCategory) {
  const ws = workspaces[currentId];
  if (
    !ws.resourceCategories ||
    !dragState.sourceCategory ||
    dragState.sourceIndex === -1
  )
    return false;

  const resource = ws.resourceCategories[dragState.sourceCategory].splice(
    dragState.sourceIndex,
    1
  )[0];

  if (!ws.resourceCategories[targetCategory]) {
    ws.resourceCategories[targetCategory] = [];
  }
  ws.resourceCategories[targetCategory].push(resource);
  return true;
}

function moveTabToTab(targetIndex) {
  const ws = workspaces[currentId];
  if (!ws.tabs || dragState.sourceIndex === -1) return false;

  const tab = ws.tabs.splice(dragState.sourceIndex, 1)[0];
  ws.tabs.splice(targetIndex, 0, tab);
  return true;
}

function moveResourceToResource(targetCategory, targetIndex) {
  const ws = workspaces[currentId];
  if (
    !ws.resourceCategories ||
    !dragState.sourceCategory ||
    dragState.sourceIndex === -1
  )
    return false;

  const resource = ws.resourceCategories[dragState.sourceCategory].splice(
    dragState.sourceIndex,
    1
  )[0];

  if (!ws.resourceCategories[targetCategory]) {
    ws.resourceCategories[targetCategory] = [];
  }

  ws.resourceCategories[targetCategory].splice(targetIndex, 0, resource);
  return true;
}

function moveTabToResource(targetCategory) {
  const ws = workspaces[currentId];
  if (!ws.tabs || dragState.sourceIndex === -1) return false;

  const tab = ws.tabs[dragState.sourceIndex];

  // Check if tab already exists in target category
  if (ws.resourceCategories[targetCategory]?.some((r) => r.url === tab.url)) {
    return false; // Already exists
  }

  // Remove from tabs
  ws.tabs.splice(dragState.sourceIndex, 1);

  // Add to resource category
  if (!ws.resourceCategories[targetCategory]) {
    ws.resourceCategories[targetCategory] = [];
  }
  ws.resourceCategories[targetCategory].push(tab);

  return true;
}

function openResourceAsTab() {
  const ws = workspaces[currentId];
  if (
    !ws.resourceCategories ||
    !dragState.sourceCategory ||
    dragState.sourceIndex === -1
  )
    return false;

  const resource =
    ws.resourceCategories[dragState.sourceCategory][dragState.sourceIndex];

  // Check if tab is already open
  if (ws.tabs?.some((t) => t.url === resource.url)) {
    return false; // Already open
  }

  // Open the resource as a new tab (don't remove from resource category)
  openOrActivateTab(resource.url);

  return true;
}

function moveResourceToTab(targetIndex) {
  const ws = workspaces[currentId];
  if (
    !ws.resourceCategories ||
    !dragState.sourceCategory ||
    dragState.sourceIndex === -1
  )
    return false;

  const resource =
    ws.resourceCategories[dragState.sourceCategory][dragState.sourceIndex];

  // Check if tab is already open
  if (ws.tabs?.some((t) => t.url === resource.url)) {
    return false; // Already open
  }

  // Remove from resources
  ws.resourceCategories[dragState.sourceCategory].splice(
    dragState.sourceIndex,
    1
  );

  // Add to tabs
  if (!ws.tabs) ws.tabs = [];
  ws.tabs.splice(targetIndex, 0, resource);

  return true;
}

function addDropZoneFeedback() {
  // Add visual feedback to tab list
  const tabList = document.getElementById("tabList");
  if (tabList) {
    tabList.classList.add("drop-zone-active");
    if (dragState.dragType === "tab") {
      // For tabs, always show blue (less bright if already there)
      const tab = dragState.draggedData;
      const isAlreadyThere = workspaces[currentId]?.tabs?.some(
        (t) => t.url === tab.url
      );
      if (isAlreadyThere) {
        tabList.classList.add("tab-zone-dim");
      } else {
        tabList.classList.add("tab-zone");
      }
    } else if (dragState.dragType === "resource") {
      // For resources, always show blue (less bright if already open)
      const resource = dragState.draggedData;
      const isAlreadyOpen = workspaces[currentId]?.tabs?.some(
        (t) => t.url === resource.url
      );
      if (isAlreadyOpen) {
        tabList.classList.add("tab-zone-dim");
      } else {
        tabList.classList.add("tab-zone");
      }
    } else if (isValidDropZone("tabList")) {
      tabList.classList.add("tab-zone");
    } else {
      tabList.classList.add("tab-zone-dim");
    }
  }

  // Add visual feedback to resource categories
  const resourceCategories = document.querySelectorAll(".resource-category");
  resourceCategories.forEach((category) => {
    category.classList.add("drop-zone-active");

    if (dragState.dragType === "resource") {
      // For resource to resource, check if already in this specific category
      const categoryName = category.querySelector("h4")?.textContent;
      const resource = dragState.draggedData;
      const isAlreadyInCategory = workspaces[currentId]?.resourceCategories?.[
        categoryName
      ]?.some((r) => r.url === resource.url);
      if (isAlreadyInCategory) {
        category.classList.add("resource-zone-dim");
      } else {
        category.classList.add("resource-zone");
      }
    } else if (dragState.dragType === "tab") {
      // For tab to category, check if tab is already in this specific category
      const categoryName = category.querySelector("h4")?.textContent;
      const tab = dragState.draggedData;
      const isAlreadyInCategory = workspaces[currentId]?.resourceCategories?.[
        categoryName
      ]?.some((r) => r.url === tab.url);
      if (isAlreadyInCategory) {
        category.classList.add("resource-zone-dim");
      } else {
        category.classList.add("resource-zone");
      }
    } else if (isValidDropZone("category")) {
      category.classList.add("resource-zone");
    } else {
      category.classList.add("resource-zone-dim");
    }
  });

  // Show and add visual feedback to delete zone
  const deleteZone = document.getElementById("deleteZone");
  if (deleteZone) {
    deleteZone.style.display = "flex";
    deleteZone.classList.add("drop-zone-active");
    deleteZone.classList.add("delete-zone");
  }
}

function removeDropZoneFeedback() {
  // Remove visual feedback from tab list
  const tabList = document.getElementById("tabList");
  if (tabList) {
    tabList.classList.remove("drop-zone-active", "tab-zone", "tab-zone-dim");
  }

  // Remove visual feedback from resource categories
  const resourceCategories = document.querySelectorAll(".resource-category");
  resourceCategories.forEach((category) => {
    category.classList.remove(
      "drop-zone-active",
      "resource-zone",
      "resource-zone-dim"
    );
  });

  // Hide and remove visual feedback from delete zone
  const deleteZone = document.getElementById("deleteZone");
  if (deleteZone) {
    deleteZone.style.display = "none";
    deleteZone.classList.remove("drop-zone-active", "delete-zone");
  }
}

function removeAllDropZoneHighlights() {
  // Remove all highlight classes
  document.querySelectorAll(".drop-zone-active").forEach((el) => {
    el.classList.remove(
      "drop-zone-active",
      "drop-zone-hover",
      "drop-zone-invalid",
      "tab-zone",
      "tab-zone-dim",
      "resource-zone",
      "resource-zone-dim",
      "delete-zone"
    );
  });
}

function highlightDropZone(dropZone) {
  const { element, type } = dropZone;

  // Check if this is a valid drop zone for the current drag
  const isValid = isValidDropZone(type);

  if (isValid) {
    element.classList.add("drop-zone-hover");
  } else {
    element.classList.add("drop-zone-invalid");
  }
}

function isValidDropZone(zoneType) {
  const dragType = dragState.dragType;

  if (zoneType === "delete") {
    return true; // Always valid for delete
  }

  if (zoneType === "tabList") {
    if (dragType === "tab") {
      // Tab list should always show as valid (blue) for tabs, even if already there
      return true;
    }
    if (dragType === "resource") {
      // Resource to tab list should always show as valid (blue), even if already open
      return true;
    }
  }

  if (zoneType === "category") {
    if (dragType === "tab") {
      // For tabs, we'll handle the "already in category" case in addDropZoneFeedback
      return true;
    }
    if (dragType === "resource") {
      // Resources can move between categories, but not to the same category
      return true; // We'll handle the "already in category" case in addDropZoneFeedback
    }
  }

  return true;
}

function getCategoryNameFromElement(element) {
  const categoryElement = element.closest(".resource-category");
  return categoryElement?.querySelector("h4")?.textContent;
}

function cleanupDrag() {
  if (dragState.draggedElement) {
    dragState.draggedElement.classList.remove("dragging");
  }

  if (dragState.floatingCopy) {
    dragState.floatingCopy.remove();
  }

  // Re-enable text selection
  document.body.classList.remove("dragging-active");

  // Remove drop zone feedback
  removeDropZoneFeedback();

  // Reset drag state
  dragState.isDragging = false;
  dragState.isDragCandidate = false;
  dragState.draggedElement = null;
  dragState.draggedData = null;
  dragState.dragType = null;
  dragState.sourceIndex = -1;
  dragState.sourceCategory = null;
  dragState.floatingCopy = null;
  dragState.mouseOffset = { x: 0, y: 0 };
  dragState.candidateElement = null;
  dragState.candidateType = null;
  dragState.candidateData = null;
  dragState.candidateSourceIndex = -1;
  dragState.candidateSourceCategory = null;
  dragState.sourceWorkspaceId = null;
  dragState.sourceFolderId = null;
  dragState.candidateWorkspaceId = null;
  dragState.candidateFolderId = null;
}

function getWorkspaceDropTarget(e) {
  const elementBelow = document.elementFromPoint(e.clientX, e.clientY);

  // Check if dropping on another workspace
  const workspaceItem = elementBelow?.closest("#workspaceList li[data-workspace-id]");
  if (workspaceItem && workspaceItem !== dragState.draggedElement) {
    const workspaceId = workspaceItem.getAttribute("data-workspace-id");
    const folderId = workspaceItem.getAttribute("data-folder-id");
    return { type: "workspace", workspaceId, folderId, element: workspaceItem };
  }

  // Check if dropping on a folder header (most specific)
  const folderHeader = elementBelow?.closest(".folder-header");
  if (folderHeader) {
    const folderContainer = folderHeader.closest(".folder-container");
    const folderId = folderContainer?.getAttribute("data-folder-id");
    return { type: "folder", folderId, element: folderHeader };
  }

  // Check if dropping in general area of workspace list (between folders)
  const workspaceList = elementBelow?.closest("#workspaceList");
  if (workspaceList) {
    return { type: "general", element: workspaceList };
  }

  // Check if dropping on a folder container (but not the header)
  const folderContainer = elementBelow?.closest(".folder-container");
  if (folderContainer) {
    const folderId = folderContainer.getAttribute("data-folder-id");
    return { type: "folder", folderId, element: folderContainer };
  }

  return null;
}

function performWorkspaceDrop(dropTarget) {
  if (!dropTarget || !dragState.sourceWorkspaceId) return false;

  const workspaceId = dragState.sourceWorkspaceId;
  const workspace = workspaces[workspaceId];

  if (!workspace) return false;

  // Determine target folder
  let targetFolderId = null;

  if (dropTarget.type === "workspace") {
    // Dropping on another workspace - move to same folder and position
    const targetWorkspace = workspaces[dropTarget.workspaceId];
    if (targetWorkspace) {
      targetFolderId = targetWorkspace.folderId || null;

      // Update workspace folder first
      workspace.folderId = targetFolderId;

      // To position the workspace before the target, we change its ID to be slightly less
      // than the target's ID (workspaces are sorted by ID)
      const targetId = dropTarget.workspaceId;
      const currentIdNum = parseInt(workspaceId);
      const targetIdNum = parseInt(targetId);

      // Only change if we need to move it before the target
      if (currentIdNum >= targetIdNum) {
        // Generate a new ID that's slightly less than targetId
        const newIdNum = targetIdNum - 1;
        const newId = newIdNum.toString();

        // Move workspace to new ID
        workspaces[newId] = workspace;
        delete workspaces[workspaceId];

        // Update currentId if needed
        if (workspaceId === currentId) {
          currentId = newId;
          chrome.storage.local.set({ lastWorkspaceId: newId });
        }

        // Update workspace title if it's the current workspace
        if (workspaceId === currentId || newId === currentId) {
          updateWorkspaceTitle(workspaces[newId] || workspace);
        }

        return true;
      }
    }
  } else if (dropTarget.type === "folder") {
    // Dropping into a folder
    targetFolderId = dropTarget.folderId;
  } else if (dropTarget.type === "general") {
    // Dropping in general area (no folder)
    targetFolderId = null;
  }

  // Update workspace folder
  workspace.folderId = targetFolderId;

  // Update workspace title if it's the current workspace
  if (workspaceId === currentId) {
    updateWorkspaceTitle(workspace);
  }

  return true;
}

function cleanupWorkspaceDrag() {
  if (dragState.draggedElement) {
    dragState.draggedElement.classList.remove("dragging");
  }

  if (dragState.floatingCopy) {
    dragState.floatingCopy.remove();
  }

  // Re-enable text selection
  document.body.classList.remove("dragging-active");

  document.querySelectorAll(".workspace-drop-target, .workspace-drop-target-invalid").forEach(el => {
    el.classList.remove("workspace-drop-target", "workspace-drop-target-invalid");
  });

  dragState.isDragging = false;
  dragState.isDragCandidate = false;
  dragState.draggedElement = null;
  dragState.draggedData = null;
  dragState.dragType = null;
  dragState.sourceWorkspaceId = null;
  dragState.sourceFolderId = null;
  dragState.floatingCopy = null;
  dragState.candidateElement = null;
  dragState.candidateType = null;
  dragState.candidateData = null;
  dragState.candidateWorkspaceId = null;
  dragState.candidateFolderId = null;
}

// Keyboard event listener
document.addEventListener("keydown", (e) => {
  // Don't trigger keybinds when typing in inputs or when modals are open
  if (
    e.target.tagName === "INPUT" ||
    e.target.tagName === "TEXTAREA" ||
    document.querySelector(".settings-modal.active") ||
    document.querySelector(".quick-search-overlay")
  ) {
    return;
  }

  // Build key combination string
  let keyCombo = "";
  if (e.ctrlKey || e.metaKey) keyCombo += "ctrl+";
  if (e.shiftKey) keyCombo += "shift+";
  if (e.altKey) keyCombo += "alt+";

  // Handle special keys
  if (e.key === " ") {
    keyCombo += "space";
  } else if (e.key === "Escape") {
    keyCombo += "escape";
  } else if (e.key === "Enter") {
    keyCombo += "enter";
  } else if (e.key === "Delete" || e.key === "Backspace") {
    keyCombo += "delete";
  } else if (e.key.startsWith("F") && e.key.length <= 3) {
    keyCombo += e.key.toLowerCase();
  } else if (e.key === ",") {
    keyCombo += ",";
  } else if (e.key === "/") {
    keyCombo += "/";
  } else if (/^[1-9]$/.test(e.key)) {
    keyCombo += e.key;
  } else if (/^[a-z]$/.test(e.key)) {
    keyCombo += e.key.toLowerCase();
  } else {
    return; // Ignore other keys
  }

  // Check if this key combination is bound
  if (keybinds[keyCombo]) {
    e.preventDefault();
    handleKeybind(keybinds[keyCombo]);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  document
    .getElementById("addWorkspaceBtn")
    .addEventListener("click", addWorkspace);

  document.getElementById("addFolderBtn").addEventListener("click", addFolder);

  document
    .getElementById("searchBtn")
    .addEventListener("click", showQuickSearch);

  document
    .getElementById("addResourceCategory")
    .addEventListener("click", addResourceCategory);

  document
    .getElementById("closeAllTabsBtn")
    .addEventListener("click", closeAllTabs);

  // Settings event listeners
  document
    .getElementById("settingsBtn")
    .addEventListener("click", showSettings);
  document
    .getElementById("closeSettingsBtn")
    .addEventListener("click", hideSettings);
  document
    .getElementById("customBackgroundInput")
    .addEventListener("change", handleCustomBackgroundUpload);

  // Background selection
  document.querySelectorAll(".background-item").forEach((item) => {
    item.addEventListener("click", () => {
      handleBackgroundSelection(item.dataset.bg);
    });
  });

  // Background control sliders
  const grainOpacitySlider = document.getElementById("grainOpacitySlider");
  const backgroundBlurSlider = document.getElementById("backgroundBlurSlider");

  if (grainOpacitySlider) {
    grainOpacitySlider.addEventListener("input", handleGrainOpacityChange);
  }

  if (backgroundBlurSlider) {
    backgroundBlurSlider.addEventListener("input", handleBackgroundBlurChange);
  }

  // Close modal when clicking backdrop
  document
    .querySelector(".settings-backdrop")
    .addEventListener("click", hideSettings);

  // Initially hide the "New Category" button
  document.getElementById("addResourceCategory").style.display = "none";

  // Initially hide the "Close All Tabs" button
  document.getElementById("closeAllTabsBtn").style.display = "none";

  // Initialize drag and drop
  initializeDragAndDrop();

  // Backup functionality
  document
    .getElementById("exportDataBtn")
    .addEventListener("click", exportData);
  document
    .getElementById("importDataBtn")
    .addEventListener("click", importData);
});
