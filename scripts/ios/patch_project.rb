# Adjusts the XcodeGen spec that `tauri ios init` writes: iOS 26 minimum and Swift enabled (the
# generated app target is Objective-C only, and the tab bar is Swift).
require "yaml"

path = ARGV.fetch(0)
spec = YAML.load_file(path)

spec["options"] ||= {}
spec["options"]["deploymentTarget"] ||= {}
spec["options"]["deploymentTarget"]["iOS"] = "26.0"

spec["settings"] ||= {}
spec["settings"]["base"] ||= {}
spec["settings"]["base"]["SWIFT_VERSION"] = "5.0"
spec["settings"]["base"]["IPHONEOS_DEPLOYMENT_TARGET"] = "26.0"

(spec["targets"] || {}).each do |_name, target|
  target["settings"] ||= {}
  target["settings"]["base"] ||= {}
  target["settings"]["base"]["SWIFT_VERSION"] = "5.0"
  target["settings"]["base"]["IPHONEOS_DEPLOYMENT_TARGET"] = "26.0"
  target["settings"]["base"]["ASSETCATALOG_COMPILER_APPICON_NAME"] = "AppIcon"
  sources = target["sources"] || []
  has_sources_dir = sources.any? { |s| (s.is_a?(Hash) ? s["path"] : s) == "Sources" }
  unless has_sources_dir
    warn "note: target #{_name} had no `Sources` entry; adding it so FlowTabBar.swift is compiled"
    sources << { "path" => "Sources" }
    target["sources"] = sources
  end
end

File.write(path, spec.to_yaml)
puts spec.to_yaml
