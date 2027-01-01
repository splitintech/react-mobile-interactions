import interactions = require("@splitin/react-mobile-interactions");

const controller: interactions.MobileBackController = interactions.createMobileBackController();
export const handled: boolean = controller.triggerBack();
