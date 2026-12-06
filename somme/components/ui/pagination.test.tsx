import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./pagination";

function renderPagination(active: string) {
  render(
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#" />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#" isActive={active === "1"}>
            1
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#" isActive={active === "2"}>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

describe("Pagination", () => {
  it("renderiza la navegación con aria-label", () => {
    renderPagination("1");
    expect(screen.getByRole("navigation", { name: "pagination" })).toBeInTheDocument();
  });

  it("marca la página activa con aria-current", () => {
    renderPagination("1");
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "2" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("incluye Previous y Next con sus labels", () => {
    renderPagination("2");
    expect(
      screen.getByRole("link", { name: "Go to previous page" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Go to next page" })
    ).toBeInTheDocument();
  });

  it("incluye la elipsis", () => {
    renderPagination("2");
    expect(screen.getByText("More pages")).toBeInTheDocument();
  });
});
