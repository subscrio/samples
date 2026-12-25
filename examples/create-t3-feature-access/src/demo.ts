import { fixture } from "./fixture.js";
console.log("Team export", await fixture("team").exportReport());
try { await fixture("starter").exportReport(); }
catch (error) { console.log("Starter export denied", (error as Error).message); }
const pilot = fixture("pilot");
console.log("Pilot first report", await pilot.saveReport({ name: "Weekly" }));
console.log("Pilot second report", await pilot.saveReport({ name: "Monthly" }));
try { await pilot.saveReport({ name: "Extra" }); }
catch (error) { console.log("Pilot limit reached", (error as Error).message); }

