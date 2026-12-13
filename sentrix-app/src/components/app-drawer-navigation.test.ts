import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drawerSections } from "./app-drawer-navigation";
import { mobileModules } from "../features/modules/module-view-model";

type DrawerItem = {
  href: string;
  moduleId?: string;
  icon: { ios: string; android: string; web: string };
};

describe("app drawer navigation", () => {
  it("keeps configured sections ordered and non-empty", () => {
    assert.equal(drawerSections[0].label, "INICIO");
    assert.ok(drawerSections.every((section) => section.items.length > 0));

    const sectionNames = drawerSections.map((section) => section.label);
    assert.ok(
      sectionNames.indexOf("RECURSOS TÉCNICOS") <
        sectionNames.indexOf("VENTAS Y CLIENTES"),
    );
    assert.ok(
      sectionNames.indexOf("VENTAS Y CLIENTES") <
        sectionNames.indexOf("INVENTARIO Y CATÁLOGO"),
    );
    assert.ok(
      sectionNames.indexOf("INVENTARIO Y CATÁLOGO") <
        sectionNames.indexOf("SISTEMA"),
    );
  });

  it("includes all mobile modules with platform-specific icons", () => {
    const items = drawerSections.flatMap(
      (section) => section.items as unknown as DrawerItem[],
    );
    const moduleItems = items.filter((item) => item.moduleId);

    assert.equal(moduleItems.length, mobileModules.length);
    for (const module of mobileModules) {
      const item = moduleItems.find(
        (candidate) => candidate.moduleId === module.id,
      );
      assert.ok(item, `missing navigation item for ${module.id}`);
      assert.equal(item?.href, `/modules/${module.id}`);
      assert.ok(item?.icon.ios);
      assert.ok(item?.icon.android);
      assert.ok(item?.icon.web);
    }
  });
});
