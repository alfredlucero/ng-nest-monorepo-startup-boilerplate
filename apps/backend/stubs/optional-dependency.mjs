// Empty stand-in for optional NestJS integrations that this Worker does not use.
// Nest loads them with optionalRequire()/tryLoadPackage() and treats an empty
// module as "not installed". See the [alias] table in wrangler.toml.
export default {};
