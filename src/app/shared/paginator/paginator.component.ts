import { Component, EventEmitter, Input, OnChanges, OnInit, Output } from "@angular/core";
import { PaginatorService } from "./paginator.service";
import { PaginatorIcon } from "../model/paginator";

interface PaginatorFilter {
  page: number;
  size: number;
}
@Component({
  selector: "app-paginator",
  templateUrl: "./paginator.component.html",
  styleUrls: ["./paginator.component.scss"]
})
export class PaginatorComponent implements OnInit, OnChanges {
  @Input() filter!: PaginatorFilter;
  @Input() totalElements: number = 0;
  @Input() pageLinkSize: number = 3;

  @Output() pageChange: EventEmitter<number> = new EventEmitter<number>();
  @Output() sizeChange: EventEmitter<number> = new EventEmitter<number>();

  totalPages: number = 0;
  visiblePages: number[] = [];
  pageSizeOptions: number[] = [10, 20, 50];
  showPageSizeOptions: boolean = false;
  paginatorIcons: PaginatorIcon[] = this.paginatorService.getIcons();

  constructor(private paginatorService: PaginatorService) {}

  ngOnInit(): void {
    this.calculatePages();
  }

  ngOnChanges(): void {
    this.calculatePages();
  }

  calculatePages(): void {
    if (!this.filter || !this.totalElements) return;

    this.totalPages = Math.ceil(this.totalElements / this.filter.size);

    const half: number = Math.floor(this.pageLinkSize / 2);
    let start: number = Math.max(this.filter.page - half, 0);
    const end: number = Math.min(start + this.pageLinkSize - 1, this.totalPages - 1);

    if (end - start + 1 < this.pageLinkSize) {
      start = Math.max(end - this.pageLinkSize + 1, 0);
    }

    this.visiblePages = [];
    for (let i: number = start; i <= end; i++) {
      this.visiblePages.push(i);
    }
  }

  goToPage(page: number) {
    if (page < 0 || page >= this.totalPages) return;
    this.pageChange.emit(page);
  }

  changePageSize(size: number) {
    this.sizeChange.emit(size);
    this.showPageSizeOptions = false;
  }

  get startIndex() {
    return this.filter.page * this.filter.size;
  }

  get endIndex() {
    return Math.min(this.startIndex + this.filter.size, this.totalElements);
  }
}
