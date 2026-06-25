import { type Request, type Response, type NextFunction } from "express";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getSession(req: Request): any {
  return req.session;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!getSession(req).userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const sess = getSession(req);
  if (!sess.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (sess.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}
