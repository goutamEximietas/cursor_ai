'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add previousStatus in Applications
    await queryInterface.addColumn('Applications', 'previousStatus', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove previousStatus from Applications
    await queryInterface.removeColumn('Applications', 'previousStatus');
  },
};
