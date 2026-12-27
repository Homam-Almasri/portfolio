import contracts from "../assets/fleet/contracts.webp";
import contractsAvif from "../assets/fleet/contracts.avif";
import dashboard from "../assets/fleet/dashboard.webp";
import dashboardAvif from "../assets/fleet/dashboard.avif";
import payroll from "../assets/fleet/payroll.webp";
import payrollAvif from "../assets/fleet/payroll.avif";

/* FleetOps itself, photographed while it ran on a database of invented drivers, clients and amounts.
   Every picture is 1600 by 1000 parts; the lightest file comes first. */
export const FLEET = { payroll: [payrollAvif, payroll], contracts: [contractsAvif, contracts], dashboard: [dashboardAvif, dashboard] };
