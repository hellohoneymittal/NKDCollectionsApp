const adminContainerKey = "adminContainer";
let selectedSewaKartaName = "";
let selectedDevoteeNameForCollectionInput = "";
let sevaKartaNameList = null;

function validateSewakartaLiveSearchSelection() {
  const adminSkNameCtrl = document.getElementById("adminSkName");
  const input = adminSkNameCtrl.value;
  if (!selectedSewaKartaName || selectedSewaKartaName !== input) {
    SHOW_ERROR_POPUP("Please select input from the list.");
    return false; // Validation failed
  }
  return true; // Validation successful
}

async function populateSewakartaPendingDonorList(devName) {
  try {
    
     const data = {
      devName: devName,
    };


    const response = await CALL_API_WITH_CACHE(
      "GET_ALL_PENDING_DONOR_LIST",
      data,
      24,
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

async function getSewaKartaNameList() {
  console.log("Fetching Sewa Karta Name List...");
  setupLiveSearch("adminSkName", "adminSkNameULList", function (selectedText) {
    selectedSewaKartaName = selectedText;
  });

  debugger;
  const response = await CALL_API_WITH_CACHE("GET_SEWAKARTA_NAME_LIST", {}, 24);
  if (response?.status) {
    sevaKartaNameList = response?.data;
  }

  if (sevaKartaNameList) {
    initializedLiveSearchControl(
      "adminSkName",
      "adminSkNameULList",
      sevaKartaNameList,
    );
  }

  SHOW_SPECIFIC_DIV("pendingAPopup");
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
  populateSewakartaPendingDonorList(selectedSewaKartaName.split(":")[0].trim());
}

function skBackClick() {
  SHOW_SPECIFIC_DIV("adminContainer");
}

function skExcelButtonClick(tableId) {
  const devNamePart = selectedSewaKartaName.split(":")[0].trim().toString();
  exportTableToExcel(tableId, `PendingList_${devNamePart}_${ExcelDate}.xlsx`);
}

function sharePendingDonorsOnWhatsApp(data, columnMap, sewaKartaName) {
  const donorRows = data.slice(1);

  if (donorRows.length === 0) {
    SHOW_ERROR_POPUP("No pending donors available to share.");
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
      const details = [amount, contactNumber].filter(Boolean);

      return `${index + 1}. *${donorName}*${amount ? ` – ${amount}` : ""}${contactNumber ? ` – M ${contactNumber}` : ""}`;
    })
    .join("\n");

  const message =
    `Hare Krishna *${sewaKartaName}*!\n` +
    "Dandwat Pranam.\n\n" +
    "Ye aapke pending donors ki list hai.\n\n" +
    donorList +
    "\n\nKripya in donors se jald se jald sampark karke in sabhi se seva grahan karne ki kripa karein.\n\n" +
    "Your servant";

  const whatsappUrl =
    "https://wa.me/?text=" + encodeURIComponent(message);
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
