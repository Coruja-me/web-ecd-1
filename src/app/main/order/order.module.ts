import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { OrderComponent } from './order.component';
import { OrderFormComponent } from './form/order-form.component';
import { OrderRouting } from './order.routing';

@NgModule({
  declarations: [OrderComponent, OrderFormComponent],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, OrderRouting],
})
export class OrderModule {}
