# BlogApp

An Express and EJS blog with MongoDB for users, posts, and comments, and Cloudinary for cover images.

## Run locally

1. Use Node.js 22 or 24 and run `npm ci`.
2. Copy `.env.example` to `.env`. Fill in the MongoDB connection string and Cloudinary credentials. Generate a signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Run `npm run dev` and open `http://localhost:8000`.

If Atlas rejects authentication, open **Database Access** to verify the database user or reset its password. Copy the connection string from the cluster's **Connect → Drivers** screen, replace the password placeholder with the URL-encoded database user password, and save it as `MONGO_URI` in `.env`. Use the database name that holds your blog data. Enter `rs` in the nodemon terminal to restart after editing `.env`.

## Deploy

1. Use `npm ci --omit=dev` to install and `npm start` to launch the app.
2. Set `NODE_ENV=production` and configure `MONGO_URI`, `SECRET`, and the three Cloudinary variables from `.env.example` in the host's environment. The app uses the host's `PORT` when provided.
3. Serve the site over HTTPS. On Render, the app uses the service's `RENDER_EXTERNAL_URL` by default. Set `APP_ORIGIN` to your custom domain's HTTPS origin, such as `https://blog.example.com`, or to the public origin if you deploy on another host. Authentication cookies require HTTPS in production.
4. If the app runs behind a reverse proxy, set `TRUST_PROXY_HOPS` to the number of trusted proxy hops between clients and the app. For a single proxy that supplies the forwarding headers and has exclusive access to the app, use `1`. This lets the login and signup rate limiter identify client IP addresses.
5. Use `/healthz` for health checks. It returns `200` when MongoDB is connected and `503` otherwise.

Keep the signing secret stable across deployments and instances so existing sessions stay valid. Existing posts keep their stored cover URLs. The app tracks Cloudinary IDs for new uploads and can remove those images when a post is updated or deleted.
