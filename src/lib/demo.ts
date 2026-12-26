import type { Profile } from "./types";

export interface DemoProfile {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  profile: Profile;
}

export const DEMO_PROFILES: DemoProfile[] = [
  {
    id: "ramesh",
    title: "Ramesh, 42",
    subtitle: "Small farmer · Bihar · 2 acres · kutcha house",
    accent: "#E8792B",
    profile: {
      name: "Ramesh Kumar",
      age: 42,
      state: "Bihar",
      gender: "Male",
      occupation: "farmer",
      annualIncome: 180000,
      familySize: 5,
      category: "OBC",
      landAcres: 2,
      hasBankAccount: true,
      hasAadhaar: true,
      houseType: "kutcha",
      hasGirlChild: true,
      girlChildAge: 14,
      isStudent: false,
      studentMarks: null,
      hasExistingLpg: false,
      hasBusiness: false,
      disability: false,
    },
  },
  {
    id: "sunita",
    title: "Sunita, 34",
    subtitle: "Street vendor · Uttar Pradesh · SC · girl child aged 7",
    accent: "#2F7D5B",
    profile: {
      name: "Sunita Devi",
      age: 34,
      state: "Uttar Pradesh",
      gender: "Female",
      occupation: "street-vendor",
      annualIncome: 140000,
      familySize: 3,
      category: "SC",
      landAcres: 0,
      hasBankAccount: true,
      hasAadhaar: true,
      houseType: "kutcha",
      hasGirlChild: true,
      girlChildAge: 7,
      isStudent: false,
      studentMarks: null,
      hasExistingLpg: false,
      hasBusiness: true,
      disability: false,
    },
  },
  {
    id: "aarav",
    title: "Aarav, 21",
    subtitle: "Post-matric student · Maharashtra · OBC · 72% marks",
    accent: "#243B82",
    profile: {
      name: "Aarav Patil",
      age: 21,
      state: "Maharashtra",
      gender: "Male",
      occupation: "student",
      annualIncome: 220000,
      familySize: 4,
      category: "OBC",
      landAcres: 0,
      hasBankAccount: true,
      hasAadhaar: true,
      houseType: "pucca",
      hasGirlChild: false,
      girlChildAge: null,
      isStudent: true,
      studentMarks: 72,
      hasExistingLpg: true,
      hasBusiness: false,
      disability: false,
    },
  },
];
