import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MainRoutingModule } from './main.routing';
import { MainComponent } from './main.component';
import { SharedModule } from '../shared/shared.module';
import { ClientsModule } from './clients/clients.module';
import { StockModule } from './stock/stock.module';

@NgModule({
  declarations: [
    MainComponent
  ],
  imports: [
    CommonModule,
    MainRoutingModule,
    SharedModule,
    ClientsModule,
    StockModule
  ]
})
export class MainModule { }
