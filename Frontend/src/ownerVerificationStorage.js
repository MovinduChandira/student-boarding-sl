
import {
  owners,
  verificationCriteria,
} from "./ownersData.js";

const STORAGE_KEY =
  "boardinglk_demo_owner_verification";

export function getVerificationRecords() {
  try {
    const records = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    return records &&
      typeof records === "object" &&
      !Array.isArray(records)
      ? records
      : {};
  } catch {
    return {};
  }
}

export function getOwnerVerification(ownerId) {
  const records = getVerificationRecords();

  return records[ownerId] || {
    status: "Pending",
    checks: {},
    remarks: "",
  };
}

export function saveOwnerVerification(ownerId, record) {
  if (!owners.some((owner) => owner.id === ownerId)) {
    return false;
  }

  const allowedStatuses = [
    "Pending",
    "Verified",
    "Rejected",
  ];

  if (!allowedStatuses.includes(record.status)) {
    return false;
  }

  if (
    record.status === "Verified" &&
    !verificationCriteria.every(
      (criterion) =>
        record.checks?.[criterion.id] === true
    )
  ) {
    return false;
  }

  try {
    const records = getVerificationRecords();

    records[ownerId] = {
      ...record,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(records)
    );

    return true;
  } catch {
    return false;
  }
}

export function isOwnerVerified(ownerId) {
  const record = getOwnerVerification(ownerId);

  return (
    record.status === "Verified" &&
    verificationCriteria.every(
      (criterion) =>
        record.checks?.[criterion.id] === true
    )
  );
}
