const cmNameLiveSearch = "cmNameLiveSearch";
const cmAmountTxtBox = "cmAmountTxtBox";
const cmPaymentDdl = "cmPaymentDdl";
const cmTransactionForDdl = "cmTransactionForDdl";
const cmUploadControl = "cmUploadControl";
const cmNotesTxtBox = "cmNotesTxtBox";
const cmNameULList = "cmNameULList";

const cmTableTHead = "cmTableTHead";
const cmTableTBody = "cmTableTBody";
let selectedfile = "";
let selectedFileType = "";
let selectedFileName = "";

let selectedFile64String = "";
let selectedDonorName = "";
let selectedRecurringDonorName = "";
let masterList = [];

let saveRequest = {
  apiType: "",
  selectedFileType: "",
  selectedFileName: "",
  selectedFile64String: "",
  sewakartaName: "",
  facilitatorName: "",
  timestamp: "",
  devoteeName: "",
  donorName: "",
  donationAmount: "",
  modeOfPayment: "",
  screenshot: "",
  receiptsNo: "",
  notes: "",
};

const dateForExcel = getFormattedDateForDownload();
// Populate the list with cities
const cmNameULListCtrl = document.getElementById(cmNameULList);
const cmNameLiveSearchCtrl = document.getElementById(cmNameLiveSearch);

function toggleTransactionForDropdown() {
  const paymentMethodDropDown = document.getElementById("cmPaymentDdl");
  const transactionForContainer = document.getElementById(
    "cmTransactionForContainer",
  );
  const transactionForDropDown = document.getElementById("cmTransactionForDdl");

  if (
    !paymentMethodDropDown ||
    !transactionForContainer ||
    !transactionForDropDown
  ) {
    return;
  }

  const isCashSelected = paymentMethodDropDown.value === "Cash";
  transactionForContainer.style.display = isCashSelected ? "block" : "none";
  transactionForDropDown.required = isCashSelected;

  if (!isCashSelected) {
    transactionForDropDown.selectedIndex = 0;
  }
}

document.addEventListener("DOMContentLoaded", function () {
  setupLiveSearch("cmNameLiveSearch", "cmNameULList", function (selectedText) {
    selectedDonorName = selectedText;
  });

  setupLiveSearch(
    "cmrNameLiveSearch",
    "cmrNameULList",
    function (selectedText) {
      selectedRecurringDonorName = selectedText;
    },
  );

  const paymentMethodDropDown = document.getElementById("cmPaymentDdl");
  paymentMethodDropDown.addEventListener(
    "change",
    toggleTransactionForDropdown,
  );
  toggleTransactionForDropdown();
});

function validateDonorSelection() {
  const input = cmNameLiveSearchCtrl.value;
  if (!selectedDonorName || selectedDonorName !== input) {
    SHOW_ERROR_POPUP("Please select a donor from the list.");
    return false; // Validation failed
  }
  return true; // Validation successful
}

// Async function to fetch data
async function getCollectionMasterDataAsync(devName) {
  try {
    const data = {
      devName: devName,
    };
    const response = await CALL_API("GET_COLLECTION_MASTER_DATA", data);
    if (response.status) {
      ShowPopup("cmCollectionListContainer");
      console.log("response.data - ", response.data);
      const modifiedData = preprocessCMData(response.data);
      fillDynamicTableRows(modifiedData, cmTableTHead, cmTableTBody);
    }
  } catch (error) {
    console.error("Error fetching data:", error);
    return null; // Return null if there's an error
  }
}


function preprocessCMData(response) {
  const headers = [
    "Status",
    "Date",
    "Donor Name",
    "Donation Amount",
    "Mode of Payment",
    "Screenshot",
    "Notes"
  ];

  const data = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : [];

  return [
    headers,
    ...data.map(row =>
      headers.map(header => row[header] ?? "")
    )
  ];
}


async function cmTotalCollectionBtnClick() {
  const devoteeNameCM = localStorage
    .getItem(bheeshmUserNameLSKey)
    .toString()
    .trim();
  IsLoading(true);
  await getCollectionMasterDataAsync(devoteeNameCM);
  IsLoading(false);
}

// Function to run on page load
async function initializeCollctionMasterPage(devName) {
  
  const request = {
    apiType: "",
    devName: devName,
  };

  const response = await CALL_API_WITH_CACHE("GET_DONOR_NAME_LIST", request);
  populateCollectionInputForm(devName, response);
}

async function initializeCollctionMasterPageWithReload(isReload = false, devName = "") {
  // No name passed (e.g. the Refresh button): use the devotee whose form is
  // open, which is the one an admin picked, else the logged-in user
  const devNameLcl =
    devName || localStorage.getItem(bheeshmUserNameLSKey) || loginUserName;
  const request = {
    apiType: "",
    devName: devNameLcl,
  };

  const response = await CALL_API_WITH_CACHE(
    "GET_DONOR_NAME_LIST",
    request,
    "",
    isReload,
  );
  populateCollectionInputForm(devNameLcl, response);
}

function populateCollectionInputForm(devName, response) {
  if (response.status) {
    masterList = response.data;

    initializedLiveSearchControl(
      "cmrNameLiveSearch",
      "cmrNameULList",
      masterList,
    );

    masterList.unshift(devName);
    initializedLiveSearchControl(cmNameLiveSearch, cmNameULList, masterList);
  } else {
    SHOW_ERROR_POPUP(
      "Something went wrong , Please contact to any NKD Servants",
    );
  }
}

function cmNewDonorBtnClick() {
  HidePopup(CM_CONTANER);
  ShowPopup(DM_CONTAINER);
}

function cmFetchFile() {
  // Get the file input element
  const fileInput = document.getElementById(cmUploadControl);

  // Get the selected file(s)
  const files = fileInput.files;

  if (files.length > 0) {
    const file = files[0]; // Get the first selected file
    selectedfile = file;

    const reader = new FileReader();

    // Define the onload event handler for the FileReader
    reader.onload = function (event) {
      const base64String = event.target.result.split(",")[1]; // Remove the data URL prefix
      selectedFile64String = base64String;
      cmShowFilePreview(file, event.target.result);
    };

    reader.readAsDataURL(file);
  } else {
    // Picker was cancelled, which also clears the input
    cmRemoveFile();
  }
}

function cmShowFilePreview(file, dataUrl) {
  document.getElementById("cmUploadPreviewImg").src = dataUrl;
  document.getElementById("cmUploadPreviewName").innerText = file.name;
  document.getElementById("cmUploadPreviewSize").innerText = formatFileSize(
    file.size,
  );
  HidePopup(cmUploadControl);
  ShowPopup("cmUploadPreview");
}

function cmRemoveFile() {
  ClearTextBoxValue(cmUploadControl);
  selectedfile = "";
  selectedFile64String = "";

  document.getElementById("cmUploadPreviewImg").removeAttribute("src");
  HidePopup("cmUploadPreview");
  document.getElementById(cmUploadControl).style.display = "block";
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

async function cmSubmitBtnClick() {
  if (!validateDonorSelection()) return;

  const donorNameVal = GetControlValue(cmNameLiveSearch)
    .split("--")[0]
    .toString()
    .trim();
  const amount = GetControlValue(cmAmountTxtBox);
  const paymentMethod = GetControlValue(cmPaymentDdl);
  const transactionFor =
    paymentMethod === "Cash"
      ? document.getElementById("cmTransactionForDdl")?.value || ""
      : "";
  const notes = GetControlValue(cmNotesTxtBox);
  const devoteeNameCM = localStorage.getItem(bheeshmUserNameLSKey);
  const devoteeFacNameCM = localStorage.getItem(bheeshmUserFacilitatorLSKey);

  if (!donorNameVal) {
    SHOW_ERROR_POPUP("Enter Devotee Name");
    return;
  }
  if (!amount) {
    SHOW_ERROR_POPUP("Enter Amount");
    return;
  }
  if (!paymentMethod) {
    SHOW_ERROR_POPUP("Choose Payment Options");
    return;
  }
  if (paymentMethod === "Cash" && !transactionFor) {
    SHOW_ERROR_POPUP("Please select Transaction For when payment is Cash");
    return;
  }
  if (
    (paymentMethod == "NEFT" || paymentMethod == "Cheque") &&
    !selectedfile?.name
  ) {
    SHOW_ERROR_POPUP("Upload File is required for NEFT / Cheque");

    return;
  }

  saveRequest.selectedFileType = selectedfile?.type;
  saveRequest.selectedFileName = selectedfile?.name;
  saveRequest.selectedFile64String = selectedFile64String;
  saveRequest.sewakartaName = devoteeNameCM;
  saveRequest.devoteeName = devoteeNameCM;
  saveRequest.facilitatorName = devoteeFacNameCM;
  saveRequest.timestamp = DATE_UTC;
  saveRequest.donorName = donorNameVal;
  saveRequest.donationAmount = amount;
  saveRequest.modeOfPayment = paymentMethod;
  saveRequest.screenshot = "";
  saveRequest.receiptsNo = "";
  saveRequest.notes = notes;
  saveRequest.transactionFor = transactionFor;
  saveRequest.timestamp = DATE_UTC;

  const response = await CALL_API("SAVE_COLLECTION_MASTER_DATA", saveRequest);

  if (response?.status) {
    resetFormFields();
    SHOW_SUCCESS_POPUP("Data saved successfully!");
  } else {
    SHOW_ERROR_POPUP("Data not saved");
  }
}

function resetFormFields() {
  ClearTextBoxValue(cmNameLiveSearch);
  ClearTextBoxValue(cmAmountTxtBox);
  cmRemoveFile();
  ClearTextBoxValue(cmNotesTxtBox);
  ClearDropdownValue(cmPaymentDdl);
  ClearDropdownValue(cmTransactionForDdl);

  const transactionForContainer = document.getElementById(
    "cmTransactionForContainer",
  );
  const transactionForDropDown = document.getElementById("cmTransactionForDdl");

  if (transactionForContainer) {
    transactionForContainer.style.display = "none";
  }

  if (transactionForDropDown) {
    transactionForDropDown.required = false;
    transactionForDropDown.selectedIndex = 0;
  }

  selectedDonorName = "";
  selectedRecurringDonorName = "";
  selectedfile = "";
  selectedFile64String = "";
  selectedFileType = "";
  selectedFileName = "";
  saveRequest.transactionFor = "";
  saveRequest.selectedFileType = "";
  saveRequest.selectedFileName = "";
  saveRequest.selectedFile64String = "";
}

function cmClearBtnClick() {
  resetFormFields();
}

async function cmPedningDonorBtnClick() {
  try {
    const devoteeNameCM = localStorage.getItem(bheeshmUserNameLSKey);
    const response = await CALL_API("GET_PENDING_DONOR_LIST", {
      devName: devoteeNameCM,
    });

    if (response?.status) {
      ShowPopup("cmPendingDonorContainer");
      HidePopup("collectionMasterContainer");

      const modifiedData = preprocessPendingDonorData(response.data);
      fillDynamicTableRows(modifiedData, "pdTableHead", "pdTableBody");
    } else {
      SHOW_ERROR_POPUP("Something Went Wrong");
    }
  } catch (ex) {
    IsLoading(false); // Stop loading indicator on error
    SHOW_ERROR_POPUP("Error :- " + ex);
  }
}

function cmPendingDonorContainerCancelClick() {
  ShowPopup("collectionMasterContainer");
  HidePopup("cmPendingDonorContainer");
}

function preprocessPendingDonorData(data) {
  const headers = [
    "Donor Name",
    "Last Year Collection",
    "Curent Year Collection",
    "Address",
    "Contact Number",
    "Birthday",
  ];
  const sortedData = sortObjectByValue(data || [], "Last Year Collection");

  return [
    headers,
    ...sortedData.map((row) => headers.map((header) => row[header] ?? "")),
  ];
}

function cmPendingDonorDownloadClick(tableId) {
  const devNamePart = localStorage
    .getItem(bheeshmUserNameLSKey)
    .split(" ")[0]
    .toString()
    .trim();

  exportTableToExcel(
    tableId,
    `PendingList_${devNamePart}_${dateForExcel}.xlsx`,
  );
}

function collectionListExcelBtnClick(tableId) {
  const devNamePart = localStorage
    .getItem(bheeshmUserNameLSKey)
    .split(" ")[0]
    .toString()
    .trim();

  exportTableToExcel(
    tableId,
    `CollectionList_${devNamePart}_${dateForExcel}.xlsx`,
  );
}

function cmCollectionListContainerClick() {
  ShowPopup("collectionMasterContainer");
  HidePopup("cmCollectionListContainer");
}

function openCMRContainer() {
  SHOW_CONFIRMATION_POPUP(
    "Do you want to open recurring collection form",
    openCMRContainerDiv,
  );
}

function openCMRContainerDiv() {
  SHOW_SPECIFIC_DIV("cmrContainer");
}

function cmrBackButton() {
  SHOW_SPECIFIC_DIV("collectionMasterContainer");
}

async function cmrSubmitBtnClick() {
  // Get values from the inputs

  const recurringType = document.getElementById("cmrRecurringTypeDdl").value;
  const email = document.getElementById("cmrEmailTextBox").value.trim();
  const description = document.getElementById("cmrDesTxtBox").value.trim();

  // Validate each required field
  if (!selectedRecurringDonorName) {
    SHOW_ERROR_POPUP("Name is required");
    return false;
  }
  if (!recurringType) {
    SHOW_ERROR_POPUP("Type is required.");
    return false;
  }
  if (!email) {
    SHOW_ERROR_POPUP("Email is required.");
    return false;
  } else if (!validateEmail(email)) {
    SHOW_ERROR_POPUP("Email format is invalid.");
    return false;
  }
  if (!description) {
    SHOW_ERROR_POPUP("Description is required.");
    return false;
  }

  const devNameStored = localStorage
    .getItem(bheeshmUserNameLSKey)
    .toString()
    .trim();

  const recurringData = {
    devName: devNameStored,
    donorName: selectedRecurringDonorName.split("--")[0].trim(),
    description: description,
    recurringType: recurringType,
  };
  const recurringRequest = {
    recurringData: recurringData,
    apiType: API_TYPE_CONSTANT.saveRecurringCollection,
  };

  const response = await API_HANDLER(recurringRequest);
  if (response?.status) {
    SHOW_SUCCESS_POPUP("Input saved successfully");
    resetRecurringForm();
  }
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function resetRecurringForm() {
  document.getElementById("cmrNameLiveSearch").value = "";
  document.getElementById("cmrRecurringTypeDdl").value = "";
  document.getElementById("cmrEmailTextBox").value = "";
  document.getElementById("cmrDesTxtBox").value = "";
}
