const pcSubmitBtn = "pcSubmitBtn";
const mainPasswordTxtBox = "mainPasswordTxtBox";
let loginUserName = "";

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
    if (
      response?.data?.role == ROLE_CONSTANT.admin ||
      response?.data?.role == ROLE_CONSTANT.superAdmin
    ) {
      ShowPopup("adminRoleButton");
    }
    const devName = response?.data?.devName?.toString().trim();
    loginUserName = devName;
    SET_USER_NAME_ON_SCREEN(loginUserName);
    SET_DIV_TITLE("collectionMasterContainer", "Collection Input Form");
    localStorage.setItem(bheeshmUserNameLSKey, loginUserName);
    localStorage.setItem(
      bheeshmUserFacilitatorLSKey,
      response?.data?.facilitator?.toString(),
    );
    ShowPopup(CM_CONTANER);
    HidePopup(PASSWORD_CONTAINER);
    initializeCollctionMasterPage(loginUserName);
  }
}

function clearLocalStorageOnInitialLoad() {
  // Clear specific keys
  localStorage.removeItem(bheeshmUserNameLSKey);
  localStorage.removeItem(bheeshmUserFacilitatorLSKey);

  ShowPopup("passwordContainer");
  HidePopup("collectionMasterContainer");
  ClearTextBoxValue("mainPasswordTxtBox");
}

async function logoutClick() {
  await DB_CLEAR(INDEX_DB.dbName, INDEX_DB.storeName);
  clearLocalStorageOnInitialLoad();
  resetFormFields();
}
