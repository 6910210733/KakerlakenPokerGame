"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _testing = require("@nestjs/testing");
const _developercontroller = require("./developer.controller");
const _developerservice = require("./developer.service");
describe('DeveloperController', ()=>{
    let controller;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _developerservice.DeveloperService
            ],
            controllers: [
                _developercontroller.DeveloperController
            ]
        }).compile();
        controller = module.get(_developercontroller.DeveloperController);
    });
    it('should be defined', ()=>{
        expect(controller).toBeDefined();
    });
});
