export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { parseCookie } from "cookie";
import { checkSession } from "./lib/api/serverApi";

const privateRoutes = ["/profile", "/notes"];
const publicRoutes = ["/sign-in", "/sign-up"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const accessToken = request.cookies.get("accessToken")?.value;
  const refreshToken = request.cookies.get("refreshToken")?.value;

  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route)
  );

  const isPrivateRoute = privateRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (!accessToken) {
    if (refreshToken) {
      const data = await checkSession();
      const setCookie = data.headers["set-cookie"];

      if (setCookie) {
        const cookieArray = Array.isArray(setCookie)
          ? setCookie
          : [setCookie];

        const response = NextResponse.next();

        for (const cookieStr of cookieArray) {
          const parsed = parseCookie(cookieStr);

          const options = {
            expires: parsed.Expires
              ? new Date(parsed.Expires)
              : undefined,
            path: parsed.Path,
            maxAge: Number(parsed["Max-Age"]),
          };

          if (parsed.accessToken) {
            response.cookies.set(
              "accessToken",
              parsed.accessToken,
              options
            );
          }

          if (parsed.refreshToken) {
            response.cookies.set(
              "refreshToken",
              parsed.refreshToken,
              options
            );
          }
        }

        if (isPublicRoute) {
          return NextResponse.redirect(
            new URL("/", request.url)
          );
        }

        if (isPrivateRoute) {
          return response;
        }
      }
    }

    if (isPublicRoute) {
      return NextResponse.next();
    }

    if (isPrivateRoute) {
      return NextResponse.redirect(
        new URL("/sign-in", request.url)
      );
    }
  }

  if (isPublicRoute) {
    return NextResponse.redirect(
      new URL("/", request.url)
    );
  }

  if (isPrivateRoute) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/profile/:path*",
    "/notes/:path*",
    "/sign-in",
    "/sign-up",
  ],
};