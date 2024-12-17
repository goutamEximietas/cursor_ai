'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add offerStatus in applications
    await queryInterface.addColumn('Applications', 'offerStatus', {
      type: Sequelize.INTEGER,
      allowNull: true,
      // defaultValue: 1
    });
    //add offerStatusMessage in applications
    await queryInterface.addColumn('Applications', 'offerStatusMessage', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: [],
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove offerStatus in applications
    await queryInterface.removeColumn('Applications', 'offerStatus');
    //remove offerStatusMessage in applications
    await queryInterface.removeColumn('Applications', 'offerStatusMessage');
  },
};
