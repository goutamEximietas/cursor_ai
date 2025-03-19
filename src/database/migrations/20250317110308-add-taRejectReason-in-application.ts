'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add taRejectReason in applications
    await queryInterface.addColumn('Applications', 'taRejectReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove taRejectReason in applications
    await queryInterface.removeColumn('Applications', 'taRejectReason');
  },
};
