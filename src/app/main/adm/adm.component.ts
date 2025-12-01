import { Component } from "@angular/core";
import { Router } from "@angular/router";

@Component({
  selector: "app-adm",
  templateUrl: "./adm.component.html",
  styleUrls: ["./adm.component.scss"]
})
export class AdmComponent {
  constructor(private router: Router) {}

  logout(): void {
    localStorage.clear();
    void this.router.navigate(["/login"]);
  }
}
