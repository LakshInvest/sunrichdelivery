import { expect,it } from "vitest";
import { normalizeVehicle,validVehicle,normalizeFleetMobile } from "@/team/fleet-policy";
import { mayOpenTeamPath } from "@/team/policy";
it("reuses CC vehicle formats without accepting a made-up registration",()=>{expect(normalizeVehicle("MH 24 AB 1234")).toBe("MH24AB1234");expect(validVehicle("MH24AB1234")).toBe(true);expect(validVehicle("test")).toBe(false);expect(validVehicle("26BH1234AB")).toBe(true);});
it("keeps fleet phone validation in the existing +91 format",()=>{expect(normalizeFleetMobile("+91 99999 00011")).toBe("+919999900011");expect(normalizeFleetMobile("1234")).toBeNull();});
it("hides fleet when Dispatch is hidden regardless of manager role",()=>{expect(mayOpenTeamPath("/fleet/new","DIRECTOR",["DIRECTOR"],{dispatch:"hidden"})).toBe(false);expect(mayOpenTeamPath("/fleet/new","DIRECTOR",["DIRECTOR"],{dispatch:"view"})).toBe(true);});