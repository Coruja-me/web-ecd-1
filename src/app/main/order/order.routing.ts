import { Routes, RouterModule } from '@angular/router';
import { OrderComponent } from './order.component';
import { OrderFormComponent } from './form/order-form.component';

const routes: Routes = [
  { path: '', component: OrderComponent },
  { path: 'new', component: OrderFormComponent },
  { path: 'view/:id', component: OrderFormComponent, data: { viewMode: true } },
  { path: ':id', component: OrderFormComponent },
];

export const OrderRouting = RouterModule.forChild(routes);
