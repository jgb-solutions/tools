/** Where the website serves the RPC router (apps/web/src/routes/api/rpc.$.ts). Its own module so
 * importing the path doesn't pull in the HTTP client. */
export const RPC_PATH = '/api/rpc'
