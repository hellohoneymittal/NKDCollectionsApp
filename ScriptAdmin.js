const adminContainerKey = "adminContainer";
let selectedSewaKarta = null;
let selectedDevoteeNameForCollectionInput = "";
let sevaKartaNameList = null;
let sewaKartaLiveSearchInitialized = false;

function formatSewaKartaOption(sewaKarta) {
  return `${sewaKarta.name} - ${sewaKarta.count}`;
}

function validateSewakartaLiveSearchSelection() {
  const adminSkNameCtrl = document.getElementById("adminSkName");
  const input = adminSkNameCtrl.value;
  if (!selectedSewaKarta || formatSewaKartaOption(selectedSewaKarta) !== input) {
    SHOW_ERROR_POPUP("Please select input from the list.");
    return false; // Validation failed
  }
  return true; // Validation successful
}

async function populateSewakartaPendingDonorList(
  devName,
  mobileNo,
  forceRefresh = false,
) {
  try {
    
     const data = {
      devName: devName,
    };


    const response = await CALL_API_WITH_CACHE(
      "GET_ALL_PENDING_DONOR_LIST",
      data,
      24,
      forceRefresh,
    );

    const updatedData = FILTER_ROW_DATA(response.data, {
        "Devotee Name": devName,
        "Active": "1",
        "Curent Year Collection": "",
         "Last Year Collection": { greaterThan: 0 }
      });

    if (response?.data) {
         const options = {
        columnMap: {
          "Donor Name": 1,
          "Last Year Collection": 2,
          "Curent Year Collection": 3,
          "Contact Number": 5,
          "Birthday": 6
        }
      };

      fillDynamicTableRows(
        updatedData,
        "skTableTHead",
        "skTableTBody",
        [],
        options,
      );
      const whatsappShareButton = document.getElementById(
        "skTableWhatsAppShare",
      );
      if (whatsappShareButton) {
        whatsappShareButton.onclick = function () {
          sharePendingDonorsOnWhatsApp(
            updatedData,
            options.columnMap,
            devName,
            mobileNo,
          );
        };
      }
      ShowPopup("skTableDivDownloadIcon"); // show the download icon
    } else {
      SHOW_ERROR_POPUP("Something Went Wrong");
    }
  } catch (ex) {
    SHOW_ERROR_POPUP("Error :- " + ex);
  }
}

async function adminPanelBtnClick() {
  SHOW_SPECIFIC_DIV(adminContainerKey);
}

async function getSewaKartaNameList(forceRefresh = false) {
  console.log("Fetching Sewa Karta Name List...");
  let response;
  try {
    response = await CALL_API_WITH_CACHE(
      "GET_SEWAKARTA_NAME_LIST",
      {},
      24,
      forceRefresh,
    );
  } catch (error) {
    SHOW_ERROR_POPUP("Unable to load the Sewakarta list: " + error);
    return false;
  }

  if (!response?.status || !Array.isArray(response.data)) {
    SHOW_ERROR_POPUP("Unable to load the Sewakarta list.");
    return false;
  }

  const selectedName = selectedSewaKarta?.name;
  sevaKartaNameList = response.data;
  if (selectedName) {
    selectedSewaKarta =
      sevaKartaNameList.find(function (sewaKarta) {
        return sewaKarta.name === selectedName;
      }) || null;

    const input = document.getElementById("adminSkName");
    const clearButton = document.getElementById("adminSkNameClearBtn");
    if (input) {
      input.value = selectedSewaKarta
        ? formatSewaKartaOption(selectedSewaKarta)
        : "";
    }
    if (clearButton) {
      clearButton.style.display = selectedSewaKarta ? "flex" : "none";
    }
  }

  if (!sewaKartaLiveSearchInitialized) {
    setupLiveSearch(
      "adminSkName",
      "adminSkNameULList",
      function (selectedText) {
        selectedSewaKarta =
          sevaKartaNameList.find(function (sewaKarta) {
            return formatSewaKartaOption(sewaKarta) === selectedText;
          }) || null;
      },
      "adminSkNameClearBtn",
    );
    sewaKartaLiveSearchInitialized = true;
  }

  initializedLiveSearchControl(
    "adminSkName",
    "adminSkNameULList",
    sevaKartaNameList.map(function (sewaKarta) {
      return formatSewaKartaOption(sewaKarta);
    }),
  );

  SHOW_SPECIFIC_DIV("pendingAPopup");
  return true;
}

async function getAllDevoteesList() {
  const response = await CALL_API_WITH_CACHE("GET_ALL_DEVOTEES_LIST", {}, 24);

  setupLiveSearch(
    "adminCollSkName",
    "adminCollSkNameULList",
    function (selectedText) {
      selectedDevoteeNameForCollectionInput = selectedText;
    },
  );

  if (response?.status) {
    initializedLiveSearchControl(
      "adminCollSkName",
      "adminCollSkNameULList",
      response?.data,
    );
  }

  SHOW_SPECIFIC_DIV("collectionAPopup");
}

function getSkPendingListBtnClick() {
  if (!validateSewakartaLiveSearchSelection()) return;
  populateSewakartaPendingDonorList(
    selectedSewaKarta.name,
    selectedSewaKarta.mobileNo,
  );
}

async function reIniziedAllPendingDonorList() {
  const input = document.getElementById("adminSkName");
  const hasValidSelection =
    selectedSewaKarta &&
    formatSewaKartaOption(selectedSewaKarta) === input.value;
  const selectedName = hasValidSelection ? selectedSewaKarta.name : null;
  if (!hasValidSelection) {
    selectedSewaKarta = null;
  }

  const listRefreshSucceeded = await getSewaKartaNameList(true);
  if (!listRefreshSucceeded) return;

  if (!selectedName) return;

  if (!selectedSewaKarta || selectedSewaKarta.name !== selectedName) {
    SHOW_ERROR_POPUP("The selected Sewakarta is no longer available.");
    return;
  }

  await populateSewakartaPendingDonorList(
    selectedSewaKarta.name,
    selectedSewaKarta.mobileNo,
    true,
  );
}

function skBackClick() {
  SHOW_SPECIFIC_DIV("adminContainer");
}

function skExcelButtonClick(tableId) {
  const devNamePart = selectedSewaKarta.name.trim();
  exportTableToExcel(tableId, `PendingList_${devNamePart}_${ExcelDate}.xlsx`);
}

function sharePendingDonorsOnWhatsApp(data, columnMap, sewaKartaName, mobileNo) {
  const donorRows = data.slice(1);

  if (donorRows.length === 0) {
    SHOW_ERROR_POPUP("No pending donors available to share.");
    return;
  }

  const whatsappNumber = String(mobileNo ?? "").replace(/\D/g, "");
  const recipientNumber =
    whatsappNumber.length === 10 ? `91${whatsappNumber}` : whatsappNumber;
  if (recipientNumber.length < 11 || recipientNumber.length > 15) {
    SHOW_ERROR_POPUP("Selected Sewakarta does not have a valid WhatsApp number.");
    return;
  }

  const getValue = function (row, columnName) {
    return String(row[columnMap[columnName]] ?? "").trim();
  };

  const formatAmount = function (amount) {
    const numericAmount = Number(amount.replace(/[₹,\s]/g, ""));
    if (!amount || !Number.isFinite(numericAmount)) {
      return amount;
    }

    return `₹${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
    }).format(numericAmount)}`;
  };

  const donorList = donorRows
    .map(function (row, index) {
      const donorName = getValue(row, "Donor Name");
      const amount = formatAmount(getValue(row, "Last Year Collection"));
      const contactNumber = getValue(row, "Contact Number");

      return `${index + 1}. *${donorName}*${amount ? ` – ${amount}` : ""}${contactNumber ? ` – M ${contactNumber}` : ""}`;
    })
    .join("\n");

  const message =
    `🙏 Hare Krishna (*${sewaKartaName}*)!\n` +
    "Dandwat Pranam.\n\n" +
    "Ye aapke pending donors ki list hai.\n\n" +
    donorList +
    "\n\nKripya in donors se jald se jald sampark karke in sabhi se seva grahan karne ki kripa karein.\n\n" +
    "Your servant 🙏";

  const whatsappUrl =
    `https://wa.me/${recipientNumber}?text=` + encodeURIComponent(message);
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

function validateCollDevLiveSearchSelection() {
  const adminSkNameCtrl = document.getElementById("adminCollSkName");
  const input = adminSkNameCtrl.value;
  if (
    !selectedDevoteeNameForCollectionInput ||
    selectedDevoteeNameForCollectionInput !== input
  ) {
    SHOW_ERROR_POPUP("Please select input from the list.");
    return false; // Validation failed
  }

  return true; // Validation successful
}

function goToDevCollectionInputClick() {
  if (!validateCollDevLiveSearchSelection()) return;
  const devName = selectedDevoteeNameForCollectionInput.split("--")[0].trim();
  const facName = selectedDevoteeNameForCollectionInput.split("--")[1].trim();
  localStorage.setItem(bheeshmUserNameLSKey, devName);
  localStorage.setItem(bheeshmUserFacilitatorLSKey, facName);
  initializeCollctionMasterPageWithReload(true, devName);
  SHOW_SPECIFIC_DIV(CM_CONTANER);
  SET_USER_NAME_ON_SCREEN(devName);
  SET_DIV_TITLE("collectionMasterContainer", "Collection Input Form");
}
