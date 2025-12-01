import { Routes, RouterModule } from "@angular/router";
import { StockComponent } from "./stock.component";
import { StockFormComponent } from "./form/stock-form.component";
import { ModuleWithProviders } from "@angular/core";

const routes: Routes = [
  { path: "", component: StockComponent },
  { path: "form", component: StockFormComponent },
  { path: "form/:id", component: StockFormComponent },
];

export const StockRoutingModule: ModuleWithProviders<RouterModule> = RouterModule.forChild(routes);
