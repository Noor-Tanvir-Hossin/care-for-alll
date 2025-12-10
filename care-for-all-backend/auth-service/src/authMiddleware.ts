import { Request, Response, NextFunction } from "express";
import jwt, { Secret } from "jsonwebtoken";
import { JwtPayload } from "./types";

const JWT_SECRET = process.env.JWT_SECRET || "2342134secret2342%^#$%^%2";

export interface AuthedRequest extends Request {
  user?: JwtPayload;
}

export function authMiddleware(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  // console.log(authHeader);
  
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing authorization header" });
  }

  const token = authHeader.substring("Bearer ".length);

  try {
    const decoded = jwt.verify(token as string, JWT_SECRET as Secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

//  export  const auth = () =>{
//   return async (req:Request, res:Response, next:NextFunction) =>{
//       try {
//           const token = req.headers.authorization
//       if(!token){
//           throw new Error("You are not authorized")
//       }
//       const verifiedUser = jwt.verify(token, JWT_SECRET) as JwtPayload
//       req.user = verifiedUser
//       // if(roles.length && !roles.includes(verifiedUser.role)){
//       //     throw new Error("Forbidden !!")
//       // }
//       next()
//       } catch (err) {
//         return res.status(401).json({ message: "Invalid token" });
//       }
//   }
// }