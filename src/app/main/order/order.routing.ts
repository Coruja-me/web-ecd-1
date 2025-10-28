import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrderComponent } from './order.component';
import { OrderFormComponent } from './form/order-form.component';

const routes: Routes = [
  { path: '', component: OrderComponent },
  { path: 'new', component: OrderFormComponent },
  { 
    path: 'view/:id', 
    component: OrderFormComponent, 
    data: { viewMode: true } 
  },
  { 
    path: 'edit/:id', 
    component: OrderFormComponent 
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrderRoutingModule {}
