"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DeveloperController", {
    enumerable: true,
    get: function() {
        return DeveloperController;
    }
});
const _common = require("@nestjs/common");
const _developerservice = require("./developer.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let DeveloperController = class DeveloperController {
    index() {
        return 'hello, this is developer api, Our members have: ' + this.developerService.getDevelopers().join(', ');
    }
    constructor(developerService){
        this.developerService = developerService;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], DeveloperController.prototype, "index", null);
DeveloperController = _ts_decorate([
    (0, _common.Controller)('developer'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _developerservice.DeveloperService === "undefined" ? Object : _developerservice.DeveloperService
    ])
], DeveloperController);
