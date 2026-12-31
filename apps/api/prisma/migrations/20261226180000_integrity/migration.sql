-- Keep one current row per project, package, and scope.
CREATE UNIQUE INDEX "dependencies_current_project_package_scope_key"
ON "dependencies" ("projectId", "packageName", "scope")
WHERE "isCurrent" = true;
