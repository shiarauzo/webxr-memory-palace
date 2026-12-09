export type Route = "home" | "day7" | "data";

export function pathToRoute(path: string): Route {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/day7") return "day7";
  if (p === "/data") return "data";
  return "home";
}

export function routeToPath(route: Route): string {
  if (route === "day7") return "/day7";
  if (route === "data") return "/data";
  return "/";
}

export function navigate(route: Route) {
  const path = routeToPath(route);
  if (window.location.pathname !== path) {
    history.pushState({ route }, "", path);
  }
  window.dispatchEvent(new Event("app:route"));
}

export function currentRoute(): Route {
  return pathToRoute(window.location.pathname);
}
