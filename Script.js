const pcSubmitBtn = "pcSubmitBtn";
const mainPasswordTxtBox = "mainPasswordTxtBox";
let loginUserName = "";
let canManageOtherCollections = false;

document.addEventListener("DOMContentLoaded", function () {
  const passwordInput = document.getElementById(mainPasswordTxtBox);

  // Enter in the password box signs in
  passwordInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      pcSubmitBtnClick();
    }
  });

  // Warn while Caps Lock is on
  const capsLockHint = document.getElementById("capsLockHint");
  ["keydown", "keyup"].forEach((type) => {
    passwordInput.addEventListener(type, function (event) {
      const isOn = event.getModifierState && event.getModifierState("CapsLock");
      capsLockHint.classList.toggle("is-visible", Boolean(isOn));
    });
  });
  passwordInput.addEventListener("blur", () =>
    capsLockHint.classList.remove("is-visible"),
  );
});

// Show / hide the login password
function togglePasswordVisibility() {
  const input = document.getElementById(mainPasswordTxtBox);
  const toggle = document.querySelector("#password-field .pw-toggle");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  toggle.classList.toggle("is-visible", show);
  toggle.setAttribute("aria-pressed", String(show));
  toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  input.focus();
}

function pcClearBtnClick() {
  ClearTextBoxValue(mainPasswordTxtBox);
  document.getElementById(mainPasswordTxtBox).focus();
}

// Restore a remembered login (saved for LOGIN_REMEMBER_HOURS); DB_GET returns
// null once it has expired, which brings back the password screen
document.addEventListener("DOMContentLoaded", async function () {
  let cacheResponse = null;
  try {
    cacheResponse = await DB_GET(
      "GET_DEVOTEE_INFO",
      INDEX_DB.dbName,
      INDEX_DB.storeName,
    );
  } catch (ex) {
    // storage unavailable (private mode, blocked): just ask for the password
    console.error("Could not read saved login:", ex);
  }

  if (cacheResponse?.status) {
    populateDevoteeData(cacheResponse);
  } else {
    clearLocalStorageOnInitialLoad();
  }
});

async function pcSubmitBtnClick() {
  const passwordVal = GetControlValue(mainPasswordTxtBox)
    .toString()
    .toLowerCase()
    .trim();
  LOGIN_USER_FAC_NAME = "";
  if (!passwordVal) {
    SHOW_ERROR_POPUP("Please Enter Password");
    return;
  }

  const request = {
    apiType: "",
    password: passwordVal,
  };

  // Always check the password with the server, then remember the login
  const response = await CALL_API_WITH_CACHE(
    "GET_DEVOTEE_INFO",
    request,
    LOGIN_REMEMBER_HOURS,
    true,
  );

  if (!response?.status) {
    // never remember a failed login
    await DB_DELETE("GET_DEVOTEE_INFO", INDEX_DB.dbName, INDEX_DB.storeName);
    if (response) SHOW_ERROR_POPUP(PASSWORD_ERROR_STR);
    return;
  }

  populateDevoteeData(response);
}

function populateDevoteeData(response) {
  if (response.status) {
    canManageOtherCollections = [
      ROLE_CONSTANT.admin,
      ROLE_CONSTANT.superAdmin,
    ].includes(response?.data?.role);
    document.body.classList.toggle(
      "has-admin-controls",
      canManageOtherCollections,
    );

    if (canManageOtherCollections) {
      ShowPopup("adminRoleButton");
    } else {
      HidePopup("adminRoleButton");
    }
    const devName = response?.data?.devName?.toString().trim();
    loginUserName = devName;
    setHeaderAccount(loginUserName);
    SET_USER_NAME_ON_SCREEN(loginUserName);
    SET_DIV_TITLE("collectionMasterContainer", "Collection Input Form");
    localStorage.setItem(bheeshmUserNameLSKey, loginUserName);
    localStorage.setItem(
      bheeshmUserFacilitatorLSKey,
      response?.data?.facilitator?.toString(),
    );
    SHOW_SPECIFIC_DIV(CM_CONTANER);
    initializeCollctionMasterPage(loginUserName);
  }
}

function clearLocalStorageOnInitialLoad() {
  canManageOtherCollections = false;
  document.body.classList.remove("has-admin-controls");
  setHeaderAccount("");
  HidePopup("adminRoleButton");
  SET_USER_NAME_ON_SCREEN("");

  // Clear specific keys
  localStorage.removeItem(bheeshmUserNameLSKey);
  localStorage.removeItem(bheeshmUserFacilitatorLSKey);

  SHOW_SPECIFIC_DIV(PASSWORD_CONTAINER);
  ClearTextBoxValue("mainPasswordTxtBox");
}

async function logoutClick() {
  closeHeaderAccountMenu();
  await DB_CLEAR(INDEX_DB.dbName, INDEX_DB.storeName);
  clearLocalStorageOnInitialLoad();
  resetFormFields();
}

function setHeaderAccount(devName) {
  const account = document.getElementById("headerAccount");
  const name = String(devName || "").trim();
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  account.hidden = !name;
  document.getElementById("appWorkspaceNav").hidden = !name;
  document.body.classList.toggle("has-workspace-nav", Boolean(name));
  setWorkspaceNavExpanded(false);
  document.getElementById("headerAccountName").textContent = name;
  document.getElementById("headerAccountDropdownName").textContent = name;
  document.getElementById("headerAccountTrigger").setAttribute(
    "aria-label",
    name ? `${name}, account menu` : "Account menu",
  );
  document
    .querySelectorAll("#headerAccount .user-info-block__avatar")
    .forEach((avatar) => {
      avatar.textContent = initials;
    });

  if (!name) closeHeaderAccountMenu();
}

function setWorkspaceNavExpanded(isExpanded) {
  const nav = document.getElementById("appWorkspaceNav");
  const toggle = document.getElementById("workspaceNavToggle");

  nav.classList.toggle("is-expanded", isExpanded);
  document.body.classList.toggle("workspace-nav-expanded", isExpanded);
  toggle.setAttribute("aria-expanded", String(isExpanded));
  toggle.setAttribute(
    "aria-label",
    `${isExpanded ? "Collapse" : "Expand"} collection navigation`,
  );
}

function toggleWorkspaceNav() {
  const nav = document.getElementById("appWorkspaceNav");
  setWorkspaceNavExpanded(!nav.classList.contains("is-expanded"));
}

document
  .getElementById("workspaceNavLinks")
  .addEventListener("click", function (event) {
    if (
      event.target instanceof Element &&
      event.target.closest(".workspace-nav__link")
    ) {
      setWorkspaceNavExpanded(false);
    }
  });

function closeHeaderAccountMenu() {
  document.getElementById("headerAccount").classList.remove("is-open");
  document.getElementById("headerAccountDropdown").hidden = true;
  document
    .getElementById("headerAccountTrigger")
    .setAttribute("aria-expanded", "false");
}

function toggleHeaderAccountMenu() {
  const account = document.getElementById("headerAccount");
  const dropdown = document.getElementById("headerAccountDropdown");
  const isOpen = dropdown.hidden;
  dropdown.hidden = !isOpen;
  account.classList.toggle("is-open", isOpen);
  document
    .getElementById("headerAccountTrigger")
    .setAttribute("aria-expanded", String(isOpen));
}

document.addEventListener("click", function (event) {
  if (!document.getElementById("headerAccount").contains(event.target)) {
    closeHeaderAccountMenu();
  }
});

document.addEventListener("keydown", function (event) {
  const dropdown = document.getElementById("headerAccountDropdown");
  if (event.key === "Escape" && !dropdown.hidden) {
    closeHeaderAccountMenu();
    document.getElementById("headerAccountTrigger").focus();
  }
});
